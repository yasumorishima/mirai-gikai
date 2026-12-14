/**
 * 要約がまだ無い議案の要約（normal・hard）を Claude API で書く。GitHub Actions から使う。
 * キーは運営者の Anthropic API キー（ANTHROPIC_API_KEY）。月の利用枠の中だけで動かし、
 * 枠が尽きて API がエラーを返したらそこで止める。サイトの利用者のためには動かさない。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data summarize plan  --limit 10 [--slug r08-4] --out plan.json
 *   pnpm --filter @mirai-gikai/yokohama-data summarize write --plan plan.json --report report.json [--max-usd 3]
 *
 * plan  … 新しい会期から順に、要約の無い議案を limit 件まで選ぶ（継続の議案は最初の会期のフォルダ）
 * write … 1 議案ずつ：資料（PDF のテキスト。PDF が無ければ「内容：」の文）を作る
 *         → 書く回 → 資料と照らして直す回（2 回とも同じ「決まり＋資料」を先頭に置き、キャッシュを共有）
 *         → 形と決まりを確かめて 2 ファイルに書く。
 *         残高・認証・混雑で API が断ったら、または今回の費用が --max-usd を超えたら、そこで止めて残りを報告する
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import {
  buildSyncPayload,
  parseContentFile,
  readContentFiles,
  readSessions,
  uuidV5,
} from "./build-sync";
import type { ContentCache, ScrapedBill, ScrapedSession } from "./types";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);
const sessionsDir = path.join(repoRoot, "data/yokohama/sessions");
const contentsDir = path.join(repoRoot, "data/yokohama/contents");
const cacheDir = path.join(repoRoot, ".cache");
const promptDir = path.join(repoRoot, "packages/yokohama-data/prompts");
/**
 * 書けなかった議案の記録（PR に入る）。MAX_FAILURES 回失敗した議案は次から選ばない
 * （毎日同じ議案で費用を使い、ほかの議案が進まなくなるのを防ぐ）。消せばまた選ばれる
 */
const failuresFile = path.join(repoRoot, "data/yokohama/summary-failures.json");
export const MAX_FAILURES = 2;
type Failures = Record<string, { count: number; reason: string }>;

async function readFailures(): Promise<Failures> {
  return readFile(failuresFile, "utf8")
    .then((s) => JSON.parse(s) as Failures)
    .catch(() => ({}));
}

const USER_AGENT =
  "mirai-gikai-yokohama-bot (+https://github.com/yasumorishima/mirai-gikai)";
const ALLOWED_HOST = "www.city.yokohama.lg.jp";
const WAIT_MS = 2000;
/** 評価の言葉（書かない決まり）。見つけたらその議案は PR に入れない */
const EVALUATIVE = ["メリット", "デメリット", "懸念", "期待され", "課題"];
/** 資料と同じ文字がこれ以上続いたら「写しの疑い」として PR に書く（議案名は除いて数える） */
const COPY_WARN_CHARS = 50;

export const MODEL = process.env.SUMMARY_MODEL || "claude-opus-5-5";
const EFFORT = "high";
const MAX_TOKENS = 32000;
/**
 * 単価（米ドル / 100 万トークン）。費用の上限（--max-usd）と報告に使う。
 * 2026-12 の claude-api の表。cacheWrite は 5 分のキャッシュ（入力の 1.25 倍）
 */
const PRICES: Record<
  string,
  { input: number; output: number; cacheWrite: number; cacheRead: number }
> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  "claude-sonnet-5-5": {
    input: 2,
    output: 10,
    cacheWrite: 2.5,
    cacheRead: 0.1,
  },
  "claude-haiku-5-5": {
    input: 0.1,
    output: 0.5,
    cacheWrite: 0.125,
    cacheRead: 0.01,
  },
};

export type Target = { slug: string; billNumber: string; key: string };

export type Usage = {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
  usd: number;
};

export type Report = {
  model: string;
  done: { key: string; check: string; warnings: string[]; usage: Usage }[];
  failed: { key: string; reason: string }[];
  /** API が断って止めた理由（残高・認証・混雑）。止めていなければ null（費用の上限で止めたときも null） */
  stopped: string | null;
  /** 止めたために手を付けなかった議案 */
  pending: string[];
  total: Usage;
};

// ── plan ──────────────────────────────────────────────

function firstDate(s: ScrapedSession): string {
  return (
    s.bills
      .map((b) => b.submittedOn)
      .filter((d): d is string => d !== null)
      .sort()[0] ?? ""
  );
}

/** 要約を書く対象：同期で行になる議案（継続は最初の会期の行）のうち、要約が無いもの。新しい会期から */
export function selectTargets(
  sessions: ScrapedSession[],
  existing: Set<string>,
  limit: number,
  slug: string | null,
  skip: Set<string> = new Set()
): Target[] {
  const rowIds = new Set(buildSyncPayload(sessions).bills.map((b) => b.id));
  const ordered = [...sessions].sort(
    (a, b) =>
      firstDate(b).localeCompare(firstDate(a)) || b.slug.localeCompare(a.slug)
  );
  const out: Target[] = [];
  for (const session of ordered) {
    if (slug && session.slug !== slug) continue;
    for (const bill of session.bills) {
      if (out.length >= limit) return out;
      if (!rowIds.has(uuidV5(`bill:${bill.key}`))) continue;
      if (existing.has(bill.key) || skip.has(bill.key)) continue;
      out.push({
        slug: session.slug,
        billNumber: bill.billNumber,
        key: bill.key,
      });
    }
  }
  return out;
}

// ── 資料 ──────────────────────────────────────────────

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchPdf(url: string, file: string): Promise<void> {
  const u = new URL(url);
  if (u.protocol !== "https:" || u.host !== ALLOWED_HOST) {
    throw new Error(`市のサイト以外の URL は取りに行きません: ${url}`);
  }
  const res = await fetch(u, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(60000),
    redirect: "error",
  });
  if (!res.ok) throw new Error(`PDF ${res.status} ${res.statusText}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

function pdfToText(pdf: string, txt: string): void {
  const r = spawnSync("pdftotext", ["-layout", pdf, txt], { timeout: 120000 });
  if (r.status !== 0) throw new Error(`pdftotext が失敗: ${r.stderr}`);
}

/** 資料のテキスト（PDF。無い・文字が取れない＝画像だけの PDF なら「内容：」の文） */
async function loadSource(
  t: Target,
  bill: ScrapedBill,
  cache: ContentCache
): Promise<{ text: string; kind: string }> {
  const work = path.join(cacheDir, "summarize", t.slug, t.billNumber);
  await mkdir(work, { recursive: true });
  if (bill.pdfUrl) {
    const pdf = path.join(work, "bill.pdf");
    const txt = path.join(work, "source.txt");
    if (!existsSync(pdf)) {
      await fetchPdf(bill.pdfUrl, pdf);
      await sleep(WAIT_MS);
    }
    let text = "";
    try {
      pdfToText(pdf, txt);
      text = (await readFile(txt, "utf8")).trim();
    } catch {
      // 壊れた PDF は「内容」の文にまわす
    }
    if (text.replace(/\s+/g, "").length >= 50) {
      return { text, kind: "議案 PDF のテキスト" };
    }
  }
  const text = (cache[t.key] ?? "").trim();
  if (text.length === 0)
    throw new Error("資料が無い（PDF も「内容」も読めない）");
  return { text, kind: "市の議案一覧の「内容」の文" };
}

// ── 確かめる ──────────────────────────────────────────

/** 同じ文字が続く最長の長さ（要約の本文と資料）。空白は除いて比べる */
export function longestCommonRun(a: string, b: string): number {
  const x = a.replace(/\s+/g, "");
  const y = b.replace(/\s+/g, "");
  if (x.length === 0 || y.length === 0) return 0;
  let best = 0;
  let prev = new Uint32Array(y.length + 1);
  let cur = new Uint32Array(y.length + 1);
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : 0;
      if (cur[j] > best) best = cur[j];
    }
    [prev, cur] = [cur, prev];
    cur.fill(0);
  }
  return best;
}

/** 決まりに合っているか。合わなければ理由を返す（null なら合っている） */
export function checkRules(text: string): string | null {
  const hit = EVALUATIVE.find((w) => text.includes(w));
  return hit ? `評価の言葉「${hit}」がある` : null;
}

export type Level = { title: string; summary: string; content: string };
export type Draft = { normal: Level; hard: Level; note: string };

const LEVEL_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    content: { type: "string" },
  },
  required: ["title", "summary", "content"],
  additionalProperties: false,
};
/** 書く回も直す回も同じ形で返させる（形が同じなら、先頭のキャッシュも同じに保てる） */
const DRAFT_SCHEMA = {
  type: "object",
  properties: {
    normal: LEVEL_SCHEMA,
    hard: LEVEL_SCHEMA,
    note: { type: "string" },
  },
  required: ["normal", "hard", "note"],
  additionalProperties: false,
};

/** サイトの形（先頭の 4 行＋本文）にする。title・summary は 1 行にそろえる */
export function toContentFile(level: Level): string {
  const one = (s: string) => s.replace(/\s*\n\s*/g, " ").trim();
  return `---\ntitle: ${one(level.title)}\nsummary: ${one(level.summary)}\n---\n${level.content.trim()}\n`;
}

// ── API ───────────────────────────────────────────────

export function costOf(u: Omit<Usage, "usd">, model = MODEL): number {
  const p = PRICES[model];
  if (!p) return Number.NaN;
  return (
    (u.input * p.input +
      u.output * p.output +
      u.cacheWrite * p.cacheWrite +
      u.cacheRead * p.cacheRead) /
    1e6
  );
}

function addUsage(a: Usage, b: Usage): Usage {
  return {
    input: a.input + b.input,
    output: a.output + b.output,
    cacheWrite: a.cacheWrite + b.cacheWrite,
    cacheRead: a.cacheRead + b.cacheRead,
    usd: a.usd + b.usd,
  };
}

const ZERO: Usage = {
  input: 0,
  output: 0,
  cacheWrite: 0,
  cacheRead: 0,
  usd: 0,
};

/** 続けても無駄な失敗（残高・認証・権限・混雑）。全体を止めて Issue に書く */
export class StopError extends Error {}

/** API の失敗を、全体を止めるもの（StopError）とその議案だけのものに分ける */
export function classifyApiError(e: unknown): Error {
  if (!(e instanceof Anthropic.APIError)) {
    return e instanceof Error ? e : new Error(String(e));
  }
  const msg = `${e.status ?? ""} ${e.message}`.trim();
  // 402 billing_error、または残高不足の 400（「credit balance is too low」）
  if (e.status === 402 || /credit balance/i.test(e.message)) {
    return new StopError(`API の残高が足りない（利用枠を使い切った）: ${msg}`);
  }
  if (e instanceof Anthropic.AuthenticationError) {
    return new StopError(`API キーが通らない: ${msg}`);
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return new StopError(`API キーに権限が無い: ${msg}`);
  }
  if (e instanceof Anthropic.RateLimitError) {
    return new StopError(`API の利用上限（レート）に当たった: ${msg}`);
  }
  if (e instanceof Anthropic.InternalServerError || e.status === 529) {
    return new StopError(`API が混雑・障害で応えない: ${msg}`);
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return new StopError(`API に繋がらない: ${msg}`);
  }
  return new Error(`API エラー: ${msg}`);
}

type Ask = (task: string) => Promise<{ draft: Draft; usage: Usage }>;

/**
 * 1 議案の「決まり（system）＋資料」を先頭に固定し、そのあとに書く／直す指示を足して聞く。
 * 先頭が同じなので、2 回目は資料をキャッシュから読む（cache_read_input_tokens で確かめる）。
 */
function makeAsk(client: Anthropic, system: string, material: string): Ask {
  return async (task) => {
    let message: Anthropic.Beta.Messages.BetaMessage;
    try {
      message = await client.beta.messages
        .stream({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          // 拒否されたら、サーバー側で別のモデルに任せる（拒否の種類で行き先を選ぶ既定の形）
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: {
            effort: EFFORT,
            format: { type: "json_schema", schema: DRAFT_SCHEMA },
          },
          system: [{ type: "text", text: system }],
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: material,
                  cache_control: { type: "ephemeral" },
                },
                { type: "text", text: task },
              ],
            },
          ],
        })
        .finalMessage();
    } catch (e) {
      throw classifyApiError(e);
    }
    const u = message.usage;
    const raw = {
      input: u.input_tokens,
      output: u.output_tokens,
      cacheWrite: u.cache_creation_input_tokens ?? 0,
      cacheRead: u.cache_read_input_tokens ?? 0,
    };
    // 実際に答えたモデル（拒否で別のモデルに回ったときはそちらの単価）で数える
    const usage: Usage = { ...raw, usd: costOf(raw, message.model) };
    if (Number.isNaN(usage.usd)) usage.usd = costOf(raw, MODEL);
    if (message.stop_reason === "refusal") {
      throw Object.assign(new Error("モデルが書くのを断った（refusal）"), {
        usage,
      });
    }
    if (message.stop_reason === "max_tokens") {
      throw Object.assign(new Error("出力が長すぎて途中で切れた"), { usage });
    }
    const text = message.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("");
    let draft: Draft;
    try {
      draft = JSON.parse(text) as Draft;
    } catch {
      throw Object.assign(new Error("答えが JSON として読めない"), { usage });
    }
    return { draft, usage };
  };
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
}

function materialOf(
  bill: ScrapedBill,
  sessionName: string,
  source: { text: string; kind: string }
): string {
  const meta = {
    会期: sessionName,
    議案番号: bill.billNumber,
    議案名: bill.name,
    提出者の区分: bill.submitter,
    分類: bill.category,
    区分: bill.billType,
    提出日: bill.submittedOn,
    結果: bill.result,
    修正の動議: bill.amendments.map((a) => ({ 結果: a.result })),
    資料の種類: source.kind,
  };
  return `<資料>\n<議案の情報>\n${JSON.stringify(meta, null, 2)}\n</議案の情報>\n<議案の本文>\n${source.text}\n</議案の本文>\n</資料>`;
}

/** 1 議案：書く → 直す → 確かめる → 2 ファイルに書く。費用はどの段で失敗しても数える */
async function writeOne(
  ask: Ask,
  t: Target,
  bill: ScrapedBill,
  sourceText: string,
  prompts: { write: string; check: string },
  spent: (u: Usage) => void
): Promise<{ check: string; warnings: string[] }> {
  const call = async (task: string) => {
    try {
      const r = await ask(task);
      spent(r.usage);
      return r.draft;
    } catch (e) {
      const u = (e as { usage?: Usage }).usage;
      if (u) spent(u);
      throw e;
    }
  };

  const first = await call(prompts.write);
  const checked = await call(
    fill(prompts.check, {
      DRAFT: JSON.stringify(
        { normal: first.normal, hard: first.hard },
        null,
        2
      ),
    })
  );

  const files: [string, Level][] = [
    ["normal", checked.normal],
    ["hard", checked.hard],
  ];
  const warnings: string[] = [];
  const bodies: [string, string][] = [];
  for (const [level, value] of files) {
    const rel = `data/yokohama/contents/${t.slug}/${t.billNumber}.${level}.md`;
    const body = toContentFile(value);
    let parsed: ReturnType<typeof parseContentFile>;
    try {
      parsed = parseContentFile(body, rel);
    } catch (e) {
      throw new Error(
        `${level} の形が違う: ${e instanceof Error ? e.message : e}`
      );
    }
    // 議案名そのものに含まれる語（例「〜課題への対応」）は評価・写しとして数えない
    const own = `${parsed.title}\n${parsed.summary}\n${parsed.content}`
      .split(bill.name)
      .join("");
    const broken = checkRules(own);
    if (broken) throw new Error(`${level}: ${broken}`);
    const run = longestCommonRun(own, sourceText);
    if (run >= COPY_WARN_CHARS) {
      warnings.push(`${level}: 資料と同じ文字が ${run} 字続く（写しの疑い）`);
    }
    bodies.push([path.join(repoRoot, rel), body]);
  }
  // 両方とも確かめてから書く（片方だけのファイルを残さない）
  await mkdir(path.join(contentsDir, t.slug), { recursive: true });
  for (const [file, body] of bodies) await writeFile(file, body);
  return { check: checked.note.trim().split("\n").at(-1) ?? "", warnings };
}

// ── main ──────────────────────────────────────────────

function arg(argv: string[], name: string): string | null {
  const i = argv.indexOf(name);
  return i >= 0 ? (argv[i + 1] ?? null) : null;
}

async function main() {
  const [cmd, ...argv] = process.argv.slice(2);
  const sessions = await readSessions(sessionsDir);

  if (cmd === "plan") {
    const limit = Number(arg(argv, "--limit") ?? "10");
    const slug = arg(argv, "--slug");
    const out = arg(argv, "--out");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new Error("--limit は 1〜100 の整数で指定してください");
    }
    if (slug !== null && !/^r\d{2}-r?\d+$/.test(slug)) {
      throw new Error(`--slug の形が違います: ${slug}`);
    }
    if (!out) throw new Error("--out が要ります");
    const files = await readContentFiles(contentsDir);
    const existing = new Set(files.map((f) => `${f.slug}:${f.billNumber}`));
    const failures = await readFailures();
    const skip = new Set(
      Object.entries(failures)
        .filter(([, f]) => f.count >= MAX_FAILURES)
        .map(([k]) => k)
    );
    const targets = selectTargets(sessions, existing, limit, slug, skip);
    if (skip.size > 0) {
      console.log(
        `${MAX_FAILURES} 回書けなかったので選ばない議案 ${skip.size} 件（data/yokohama/summary-failures.json）`
      );
    }
    await writeFile(out, `${JSON.stringify(targets, null, 2)}\n`);
    console.log(`要約を書く議案 ${targets.length} 件`);
    for (const t of targets) console.log(`  ${t.key}`);
    return;
  }

  if (cmd === "write") {
    const planFile = arg(argv, "--plan");
    const reportFile = arg(argv, "--report");
    const maxUsd = Number(arg(argv, "--max-usd") ?? "3");
    if (!planFile || !reportFile)
      throw new Error("--plan と --report が要ります");
    if (!Number.isFinite(maxUsd) || maxUsd <= 0) {
      throw new Error("--max-usd は正の数で指定してください");
    }
    if (!PRICES[MODEL]) throw new Error(`単価の分からないモデルです: ${MODEL}`);
    const targets = JSON.parse(await readFile(planFile, "utf8")) as Target[];
    const bySlug = new Map(sessions.map((s) => [s.slug, s]));
    const report: Report = {
      model: MODEL,
      done: [],
      failed: [],
      stopped: null,
      pending: [],
      total: { ...ZERO },
    };
    const failures = await readFailures();
    const save = async () => {
      await writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`);
      const sorted = Object.fromEntries(
        Object.entries(failures).sort(([a], [b]) => a.localeCompare(b))
      );
      if (Object.keys(sorted).length > 0 || existsSync(failuresFile)) {
        await writeFile(failuresFile, `${JSON.stringify(sorted, null, 2)}\n`);
      }
    };
    const client = new Anthropic({ maxRetries: 3 });
    const system = await readFile(path.join(promptDir, "system.md"), "utf8");
    const prompts = {
      write: await readFile(path.join(promptDir, "write.md"), "utf8"),
      check: `${await readFile(path.join(promptDir, "check.md"), "utf8")}\n<下書き>\n{{DRAFT}}\n</下書き>\n`,
    };

    for (const [i, t] of targets.entries()) {
      if (report.total.usd >= maxUsd) {
        // 決めた上限で止まるのはふつうの動き（Issue にはしない）。残りは次の実行で書く
        console.log(
          `今回の費用が上限 $${maxUsd} に達したので止めます（$${report.total.usd.toFixed(2)}）。残り ${targets.length - i} 件は次の実行で`
        );
        break;
      }
      const session = bySlug.get(t.slug);
      const bill = session?.bills.find((b) => b.key === t.key);
      if (!session || !bill) {
        report.failed.push({ key: t.key, reason: "会期のデータに議案が無い" });
        continue;
      }
      const cache = (await readFile(
        path.join(cacheDir, "yokohama-content", `${t.slug}.json`),
        "utf8"
      )
        .then((s) => JSON.parse(s) as ContentCache)
        .catch(() => ({}))) as ContentCache;
      let usage: Usage = { ...ZERO };
      const spent = (u: Usage) => {
        usage = addUsage(usage, u);
        report.total = addUsage(report.total, u);
      };
      try {
        const source = await loadSource(t, bill, cache);
        const ask = makeAsk(
          client,
          system,
          materialOf(bill, session.name, source)
        );
        const r = await writeOne(ask, t, bill, source.text, prompts, spent);
        report.done.push({ key: t.key, ...r, usage });
        delete failures[t.key];
        console.log(
          `書いた ${t.key}　$${usage.usd.toFixed(3)}（キャッシュ読み ${usage.cacheRead}）　${r.check}`
        );
      } catch (e) {
        const reason = e instanceof Error ? e.message : String(e);
        if (e instanceof StopError) {
          report.stopped = reason;
          report.pending = targets.slice(i).map((x) => x.key);
          console.error(`止めました（${t.key}）: ${reason}`);
          break;
        }
        report.failed.push({ key: t.key, reason });
        failures[t.key] = {
          count: (failures[t.key]?.count ?? 0) + 1,
          reason: reason.slice(0, 300),
        };
        console.error(`書けなかった ${t.key}: ${reason}`);
      }
      await save();
    }
    await save();
    console.log(
      `書いた ${report.done.length}・書けなかった ${report.failed.length}・残り ${report.pending.length}・費用 $${report.total.usd.toFixed(2)}（${MODEL}）`
    );
    return;
  }

  throw new Error("usage: summarize plan|write ...");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
