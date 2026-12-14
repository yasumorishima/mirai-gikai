/**
 * 要約がまだ無い議案の要約（normal・hard）を、Claude Code で書く。GitHub Actions から使う。
 * Claude Code は運営者の定額プラン（CLAUDE_CODE_OAUTH_TOKEN）で動かす。サイトの利用者のためには動かさない。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data summarize plan  --limit 10 [--slug r08-4] --out plan.json
 *   pnpm --filter @mirai-gikai/yokohama-data summarize write --plan plan.json --report report.json
 *
 * plan  … 新しい会期から順に、要約の無い議案を limit 件まで選ぶ（継続の議案は最初の会期のフォルダ）
 * write … 1 議案ずつ：資料（PDF のテキスト。PDF が無ければ「内容：」の文）を .cache に置く
 *         → Claude が書く → 別の Claude が資料と照らして直す → 形と決まりを確かめる
 *         プランの上限・認証の失敗に当たったら、そこで止めて残りを報告する
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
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

const USER_AGENT =
  "mirai-gikai-yokohama-bot (+https://github.com/yasumorishima/mirai-gikai)";
const ALLOWED_HOST = "www.city.yokohama.lg.jp";
const WAIT_MS = 2000;
/** 評価の言葉（書かない決まり）。見つけたらその議案は PR に入れない */
const EVALUATIVE = ["メリット", "デメリット", "懸念", "期待され", "課題"];
/** 資料と同じ文字がこれ以上続いたら「写しの疑い」として PR に書く（議案名は除いて数える） */
const COPY_WARN_CHARS = 50;

export type Target = { slug: string; billNumber: string; key: string };

export type Report = {
  done: { key: string; check: string; warnings: string[] }[];
  failed: { key: string; reason: string }[];
  /** 途中で止めた理由（プランの上限・認証など）。止めていなければ null */
  stopped: string | null;
  /** 止めたために手を付けなかった議案 */
  pending: string[];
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
  slug: string | null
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
      if (existing.has(bill.key)) continue;
      out.push({
        slug: session.slug,
        billNumber: bill.billNumber,
        key: bill.key,
      });
    }
  }
  return out;
}

// ── write ─────────────────────────────────────────────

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

/** 同じ文字が続く最長の長さ（要約の本文と資料）。空白は除いて比べる */
export function longestCommonRun(a: string, b: string): number {
  const x = a.replace(/\s+/g, "");
  const y = b.replace(/\s+/g, "");
  if (x.length === 0 || y.length === 0) return 0;
  let best = 0;
  let prev = new Uint16Array(y.length + 1);
  let cur = new Uint16Array(y.length + 1);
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

type ClaudeResult = { ok: true; text: string } | { ok: false; error: string };

/** Claude Code を 1 回動かす。使える道具は読む・書く・直すだけ（コマンドと Web は使わせない） */
function runClaude(prompt: string): ClaudeResult {
  const bin = process.env.CLAUDE_BIN || "claude";
  const r = spawnSync(
    bin,
    [
      "-p",
      prompt,
      "--model",
      process.env.SUMMARY_MODEL || "opus",
      "--output-format",
      "json",
      "--max-turns",
      "40",
      "--allowedTools",
      "Read,Write,Edit",
      "--disallowedTools",
      "Bash,WebFetch,WebSearch,NotebookEdit,Task",
    ],
    { cwd: repoRoot, encoding: "utf8", timeout: 15 * 60 * 1000 }
  );
  const raw = `${r.stdout ?? ""}`;
  try {
    const j = JSON.parse(raw) as { is_error?: boolean; result?: string };
    if (r.status === 0 && !j.is_error)
      return { ok: true, text: j.result ?? "" };
    return { ok: false, error: j.result || r.stderr || `exit ${r.status}` };
  } catch {
    return {
      ok: false,
      error: (r.stderr || raw || `exit ${r.status}`).slice(0, 500),
    };
  }
}

/** プランの上限・認証・トークンの問題か（そうなら続けても無駄なので全体を止める） */
export function isFatal(error: string): boolean {
  return /usage limit|rate limit|limit reached|quota|credit|unauthori[sz]ed|authentication|invalid api key|oauth|token|401|403|429|overloaded/i.test(
    error
  );
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
}

/** 変わったファイル（git が見る範囲）。要約の 2 つ以外を触っていないかを見る */
function changedFiles(): string[] {
  // -z：日本語のファイル名を \345… の形にせず、そのまま返させる
  const r = spawnSync(
    "git",
    ["status", "--porcelain", "-z", "-uall", "--", ".", ":!.cache"],
    { cwd: repoRoot, encoding: "utf8" }
  );
  if (r.status !== 0) throw new Error(`git status が失敗: ${r.stderr}`);
  return r.stdout
    .split("\0")
    .filter(Boolean)
    .map((l) => l.slice(3).normalize("NFC"));
}

async function writeOne(
  t: Target,
  bill: ScrapedBill,
  sessionName: string,
  cache: ContentCache,
  allowedBefore: Set<string>
): Promise<{ check: string; warnings: string[] }> {
  const work = path.join(cacheDir, "summarize", t.slug, t.billNumber);
  await mkdir(work, { recursive: true });
  const meta = path.join(work, "meta.json");
  const source = path.join(work, "source.txt");

  let text = "";
  if (bill.pdfUrl) {
    const pdf = path.join(work, "bill.pdf");
    if (!existsSync(pdf)) {
      await fetchPdf(bill.pdfUrl, pdf);
      await sleep(WAIT_MS);
    }
    pdfToText(pdf, source);
    text = (await readFile(source, "utf8")).trim();
  }
  if (text.length < 50) {
    // PDF が無い・文字が取れない（画像だけの PDF）ときは「内容：」の文を資料にする
    text = (cache[t.key] ?? "").trim();
    if (text.length === 0)
      throw new Error("資料が無い（PDF も「内容」も読めない）");
    await writeFile(source, `${text}\n`);
  }
  await writeFile(
    meta,
    `${JSON.stringify(
      {
        会期: sessionName,
        議案番号: bill.billNumber,
        議案名: bill.name,
        提出者の区分: bill.submitter,
        分類: bill.category,
        区分: bill.billType,
        提出日: bill.submittedOn,
        結果: bill.result,
        修正の動議: bill.amendments.map((a) => ({ 結果: a.result })),
        資料: bill.pdfUrl
          ? "議案 PDF のテキスト"
          : "市の議案一覧の「内容」の文",
      },
      null,
      2
    )}\n`
  );

  const dir = path.join(contentsDir, t.slug);
  await mkdir(dir, { recursive: true });
  const outNormal = path.join(dir, `${t.billNumber}.normal.md`);
  const outHard = path.join(dir, `${t.billNumber}.hard.md`);
  const rel = (p: string) => path.relative(repoRoot, p);
  const vars = {
    META: rel(meta),
    SOURCE: rel(source),
    OUT_NORMAL: rel(outNormal),
    OUT_HARD: rel(outHard),
  };

  const cleanup = async () => {
    await rm(outNormal, { force: true });
    await rm(outHard, { force: true });
  };

  let checkText = "";
  for (const step of ["write", "check"] as const) {
    const prompt = fill(
      await readFile(path.join(promptDir, `${step}.md`), "utf8"),
      vars
    );
    const r = runClaude(prompt);
    if (!r.ok) {
      await cleanup();
      throw Object.assign(new Error(`${step}: ${r.error}`), {
        fatal: isFatal(r.error),
      });
    }
    if (step === "check") checkText = r.text.trim().split("\n").at(-1) ?? "";
  }

  // 要約の 2 つ以外のファイルを触っていたら、その議案は入れない
  const expected = new Set(
    [rel(outNormal), rel(outHard)].map((f) => f.normalize("NFC"))
  );
  const stray = changedFiles().filter(
    (f) => !expected.has(f) && !allowedBefore.has(f)
  );
  if (stray.length > 0) {
    await cleanup();
    for (const f of stray) {
      spawnSync("git", ["checkout", "--", f], { cwd: repoRoot });
      spawnSync("git", ["clean", "-fq", "--", f], { cwd: repoRoot });
    }
    throw new Error(`要約のほかのファイルを変えた: ${stray.join(", ")}`);
  }

  const warnings: string[] = [];
  for (const out of [outNormal, outHard]) {
    if (!existsSync(out)) {
      await cleanup();
      throw new Error(`書けていない: ${rel(out)}`);
    }
    const body = await readFile(out, "utf8");
    let parsed: ReturnType<typeof parseContentFile>;
    try {
      parsed = parseContentFile(body, rel(out));
    } catch (e) {
      await cleanup();
      throw new Error(`形が違う: ${e instanceof Error ? e.message : e}`);
    }
    const all = `${parsed.title}\n${parsed.summary}\n${parsed.content}`;
    const broken = checkRules(all);
    if (broken) {
      await cleanup();
      throw new Error(`${path.basename(out)}: ${broken}`);
    }
    const run = longestCommonRun(all.split(bill.name).join(""), text);
    if (run >= COPY_WARN_CHARS) {
      warnings.push(
        `${path.basename(out)}: 資料と同じ文字が ${run} 字続く（写しの疑い）`
      );
    }
  }
  // 次の議案では、この議案の 2 つは「前からあった変更」として扱う
  for (const f of expected) allowedBefore.add(f);
  return { check: checkText, warnings };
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
    const targets = selectTargets(sessions, existing, limit, slug);
    await writeFile(out, `${JSON.stringify(targets, null, 2)}\n`);
    console.log(`要約を書く議案 ${targets.length} 件`);
    for (const t of targets) console.log(`  ${t.key}`);
    return;
  }

  if (cmd === "write") {
    const planFile = arg(argv, "--plan");
    const reportFile = arg(argv, "--report");
    if (!planFile || !reportFile)
      throw new Error("--plan と --report が要ります");
    const targets = JSON.parse(await readFile(planFile, "utf8")) as Target[];
    const bySlug = new Map(sessions.map((s) => [s.slug, s]));
    const report: Report = { done: [], failed: [], stopped: null, pending: [] };
    const allowedBefore = new Set(changedFiles());

    for (const [i, t] of targets.entries()) {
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
      try {
        const r = await writeOne(t, bill, session.name, cache, allowedBefore);
        report.done.push({ key: t.key, ...r });
        console.log(`書いた ${t.key}　${r.check}`);
      } catch (e) {
        const reason = e instanceof Error ? e.message : String(e);
        if ((e as { fatal?: boolean }).fatal) {
          report.stopped = reason;
          report.pending = targets.slice(i).map((x) => x.key);
          console.error(`止めました（${t.key}）: ${reason}`);
          break;
        }
        report.failed.push({ key: t.key, reason });
        console.error(`書けなかった ${t.key}: ${reason}`);
      }
    }
    await writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`);
    console.log(
      `書いた ${report.done.length}・書けなかった ${report.failed.length}・残り ${report.pending.length}`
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
