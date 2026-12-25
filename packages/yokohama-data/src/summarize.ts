/**
 * 要約がまだ無い議案の要約（normal・hard）を Claude API で書く。GitHub Actions から使う。
 * 認証は運営者の組織への ID 連携（GitHub Actions の ID トークン）。月の利用枠の中だけで動かし、
 * 枠が尽きて API がエラーを返したらそこで止める。サイトの利用者のためには動かさない。
 *
 *   summarize plan  --limit 5 [--slug r08-4] --state state.json --out plan.json
 *   summarize write --plan plan.json --state state.json --report report.json
 *                   [--max-usd 3] [--period-max-usd 30] [--period-day 26]
 *
 * plan  … 新しい会期から順に、要約の無い議案を limit 件まで選ぶ（継続の議案は最初の会期のフォルダ。
 *         MAX_FAILURES 回書けなかった議案は選ばない）
 * write … 1 議案ずつ：資料（PDF のテキスト。無ければ「内容：」の文）を作る → 先に入力のトークンを数え、
 *         上限を超えそうなら書かない → 書く回 → 資料と照らして直す回（2 回とも同じ「決まり＋資料」を
 *         先頭に置き、キャッシュを共有）→ 形と決まりを確かめて 2 ファイルに書く。
 *         残高・認証・混雑で API が断ったら、そこで止めて残りを報告する。
 *
 * state … 実行をまたいで持つもの（使った費用の記録・書けなかった回数）。workflow が artifact で引き継ぐ。
 *         利用枠の中で止めるため、この要約の「期間の上限」（毎月 period-day 日から・既定は利用枠の全額）も置く。
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import {
  buildSyncPayload,
  formatStarts,
  isRealDate,
  parseContentFile,
  readContentFiles,
  readSessions,
  type Start,
  uuidV5,
} from "./build-sync";
import { MAX_TAGS_PER_BILL, pickTags, readTags, type Tag } from "./tags";
import type { ContentCache, ScrapedBill, ScrapedSession } from "./types";
import { pickWards, WARDS } from "./wards";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);
const sessionsDir = path.join(repoRoot, "data/yokohama/sessions");
const contentsDir = path.join(repoRoot, "data/yokohama/contents");
const cacheDir = path.join(repoRoot, ".cache");
const promptDir = path.join(repoRoot, "packages/yokohama-data/prompts");
const tagsFile = path.join(repoRoot, "data/yokohama/tags.json");

const USER_AGENT =
  "mirai-gikai-yokohama-bot (+https://github.com/yasumorishima/mirai-gikai)";
const ALLOWED_HOST = "www.city.yokohama.lg.jp";
const WAIT_MS = 2000;
/** 評価の言葉（書かない決まり）。見つけたらその議案は PR に入れない */
const EVALUATIVE = ["メリット", "デメリット", "懸念", "期待され", "課題"];
/** 資料と同じ文字がこれ以上続いたら「写しの疑い」として PR に書く（議案名は除いて数える） */
const COPY_WARN_CHARS = 50;
/** この回数書けなかった議案は次から選ばない（同じ議案で何度も費用を使い、ほかが進まなくなるのを防ぐ） */
export const MAX_FAILURES = 2;

export const MODEL = process.env.SUMMARY_MODEL || "claude-opus-5-5";
const EFFORT = "high";
/** 1 回の出力の上限（要約 2 つ＋考える分。足りなければ「途中で切れた」で失敗になる） */
const MAX_TOKENS = 16000;
/** 先に見積もる 1 回の出力（実測が入ったら合わせる。見積もりは多めに） */
const EXPECTED_OUTPUT = 10000;
/** 資料がこれより大きい議案は書かない（人が見る）。約 15 万トークン＝書く回の入力だけで約 0.75 ドル */
const MAX_PROMPT_TOKENS = 150000;

type Price = {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
};
/**
 * 単価（米ドル / 100 万トークン）。2026-12 の claude-api の表。cacheWrite は 5 分のキャッシュ（入力の 1.25 倍）。
 * 表に無いモデル（拒否で別のモデルに回ったとき）は、高い方の単価で多めに数える
 */
const PRICES: Record<string, Price> = {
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
  "claude-opus-5": { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.5 },
};
const UNKNOWN_PRICE: Price = {
  input: 10,
  output: 50,
  cacheWrite: 12.5,
  cacheRead: 1,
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
  done: {
    key: string;
    check: string;
    tags: string[];
    /** 始まる日（無ければ空） */
    starts: Start[];
    /** 場所のある区（無ければ空） */
    wards: string[];
    warnings: string[];
    usage: Usage;
  }[];
  failed: { key: string; reason: string }[];
  /** API が断って止めた理由（残高・認証・混雑）。止めていなければ null（費用の上限で止めたときも null） */
  stopped: string | null;
  /** 止めたために手を付けなかった議案 */
  pending: string[];
  /** 費用の上限で書かなかったときの説明（1 件も書けなかったときだけ Issue にする） */
  budget: string | null;
  total: Usage;
  /** 今の期間（毎月 period-day 日から）にこの要約で使った費用（今回を含む） */
  periodUsd: number;
};

export type State = {
  spend: { at: string; usd: number }[];
  failures: Record<string, { count: number; reason: string }>;
};

// ── state ─────────────────────────────────────────────

export async function readState(file: string | null): Promise<State> {
  const empty: State = { spend: [], failures: {} };
  if (!file || !existsSync(file)) return empty;
  const s = JSON.parse(await readFile(file, "utf8")) as Partial<State>;
  return { spend: s.spend ?? [], failures: s.failures ?? {} };
}

/** 期間の始まり（毎月 day 日 0 時・日本時間）。利用枠が毎月同じ日に付与されるのに合わせる */
export function periodStart(now: Date, day: number): Date {
  const jst = new Date(now.getTime() + 9 * 3600 * 1000);
  let y = jst.getUTCFullYear();
  let m = jst.getUTCMonth();
  if (jst.getUTCDate() < day) {
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  return new Date(Date.UTC(y, m, day) - 9 * 3600 * 1000);
}

export function spentSince(state: State, start: Date): number {
  return state.spend
    .filter((s) => new Date(s.at) >= start)
    .reduce((a, s) => a + s.usd, 0);
}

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

/** 文字のうち、ふつうの日本語の文書に出る文字の割合（空白は数えない） */
export function readableRatio(text: string): number {
  // 康熙部首（⽇）・互換漢字（塚 U+FA10）などは、ふつうの字にそろえてから数える
  const chars = Array.from(text.normalize("NFKC").replace(/\s+/g, ""));
  if (chars.length === 0) return 0;
  const ok = chars.filter((c) => {
    const o = c.codePointAt(0) ?? 0;
    return (
      (o >= 0x20 && o < 0x7f) || // 英数字・記号
      (o >= 0xa0 && o <= 0xff) || // ° ± × ÷ など
      (o >= 0x2000 && o <= 0x27bf) || // 記号・℃・ローマ数字・矢印・①・罫線・△・★
      (o >= 0x2e80 && o <= 0x2fdf) || // 部首
      (o >= 0x3000 && o <= 0x30ff) || // 句読点・かな
      (o >= 0x31f0 && o <= 0x4dbf) || // 小さいカタカナ・㈱・㎡・漢字（拡張 A）
      (o >= 0x4e00 && o <= 0x9fff) || // 漢字
      (o >= 0xf900 && o <= 0xfaff) || // 互換漢字
      (o >= 0xff00 && o <= 0xffef) || // 全角の英数字・記号・半角カナ
      (o >= 0x20000 && o <= 0x2ffff) // 漢字（拡張 B〜）
    );
  });
  return ok.length / chars.length;
}

/** 割合を見るページの最小の字数（表紙などの短いページは数えない） */
const MIN_PAGE_CHARS = 30;

/**
 * pdftotext の文字が化けているか。フォントの対応表が無い PDF は、ハングルの字母や
 * カンナダ文字などの別の字になり、数字も消える。添付の表のページだけ化けることもあるので、
 * ページ（\f 区切り）ごとに見て、どれか 1 ページでも割合が 0.8 を切れば化けとする。
 * 実測（令和元年第2回・第3回、令和8年第3回の 110 件）：化けた PDF のページは 0.24 以下、
 * 読める PDF のページは 0.98 以上
 */
export function looksGarbled(text: string): boolean {
  const pages = text
    .split("\f")
    .filter((p) => p.replace(/\s+/g, "").length >= MIN_PAGE_CHARS);
  if (pages.length === 0) return readableRatio(text) < 0.8;
  return pages.some((p) => readableRatio(p) < 0.8);
}

export type Source = {
  /** 資料の文字。PDF をそのまま読ませるときは市の「内容」の文（写しの確認だけに使う） */
  text: string;
  kind: string;
  /** 文字が化けた PDF（base64）。モデルにそのまま読ませる */
  pdf?: string;
};

/** 資料（PDF の文字。化けていれば PDF そのもの。PDF が無い・取れないなら「内容：」の文） */
async function loadSource(
  t: Target,
  bill: ScrapedBill,
  cache: ContentCache
): Promise<Source> {
  const work = path.join(cacheDir, "summarize", t.slug, t.billNumber);
  await mkdir(work, { recursive: true });
  let pdfError = "";
  if (bill.pdfUrl) {
    const pdf = path.join(work, "bill.pdf");
    const txt = path.join(work, "source.txt");
    try {
      if (!existsSync(pdf)) {
        await fetchPdf(bill.pdfUrl, pdf);
        await sleep(WAIT_MS);
      }
      pdfToText(pdf, txt);
      const text = (await readFile(txt, "utf8")).trim();
      if (text.replace(/\s+/g, "").length >= 50) {
        if (!looksGarbled(text)) {
          return { text, kind: "議案 PDF のテキスト" };
        }
        return {
          text: (cache[t.key] ?? "").trim(),
          kind: "議案 PDF（文字を取り出すと化けるので、PDF をそのまま添付）",
          pdf: (await readFile(pdf)).toString("base64"),
        };
      }
      pdfError = "PDF から文字が取れない";
    } catch (e) {
      pdfError = e instanceof Error ? e.message : String(e);
    }
  }
  const text = (cache[t.key] ?? "").trim();
  if (text.length === 0) {
    throw new Error(
      `資料が無い（${pdfError || "PDF が無い"}・「内容」も読めない）`
    );
  }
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

/** モデルの書いた文を PR・Issue に載せるとき、メンションや改行で形を崩させない */
export function safeLine(s: string, max = 200): string {
  return s
    .replace(/[\r\n]+/g, " ")
    .replace(/@/g, "＠")
    .trim()
    .slice(0, max);
}

export type Level = { title: string; summary: string; content: string };
export type Draft = {
  normal: Level;
  hard: Level;
  /** テーマの名前（一覧から 1〜2 つ。数は形で縛れないので、書く前に pickTags でそろえる） */
  tags: string[];
  /** 始まる日（施行日など）。日付の決まっているものだけ。what は一部だけがその日からのときだけ（全部なら空文字） */
  starts: { date: string; what: string }[];
  /** 議案の場所のある区（一覧の名前から。市の全体なら空） */
  wards: string[];
  note: string;
};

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
/**
 * 書く回も直す回も同じ形で返させる（形が同じなら、先頭のキャッシュも同じに保てる）。
 * テーマは一覧の名前の中からだけ選ばせる。
 */
export function draftSchema(tags: readonly Tag[]) {
  return {
    type: "object",
    properties: {
      normal: LEVEL_SCHEMA,
      hard: LEVEL_SCHEMA,
      tags: {
        type: "array",
        items: { type: "string", enum: tags.map((t) => t.name) },
      },
      starts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            date: { type: "string" },
            what: { type: "string" },
          },
          required: ["date", "what"],
          additionalProperties: false,
        },
      },
      wards: {
        type: "array",
        items: { type: "string", enum: [...WARDS] },
      },
      note: { type: "string" },
    },
    required: ["normal", "hard", "tags", "starts", "wards", "note"],
    additionalProperties: false,
  };
}

/** 決まり（system.md）の {{TAGS}} に入れる、テーマの一覧 */
export function tagGuide(tags: readonly Tag[]): string {
  return tags.map((t) => `- ${t.name}：${t.description}`).join("\n");
}

/**
 * サイトの形（先頭の行＋本文）にする。title・summary は 1 行にそろえる。
 * テーマ・始まる日・区は normal にだけ書く（渡したときだけ tags:・starts:・wards: の行を足す）。
 */
export function toContentFile(
  level: Level,
  tags: readonly string[] = [],
  starts: readonly Start[] = [],
  wards: readonly string[] = []
): string {
  const one = (s: string) => s.replace(/\s*\n\s*/g, " ").trim();
  const tagLine = tags.length > 0 ? `tags: ${tags.join(", ")}\n` : "";
  const startLine =
    starts.length > 0 ? `starts: ${one(formatStarts(starts))}\n` : "";
  const wardLine = wards.length > 0 ? `wards: ${wards.join(", ")}\n` : "";
  return `---\ntitle: ${one(level.title)}\nsummary: ${one(level.summary)}\n${tagLine}${startLine}${wardLine}---\n${level.content.trim()}\n`;
}

/**
 * モデルが返した始まる日をそろえる。形の違う日付は外す（止める理由にはしない。人が PR で見る）。
 * 同じ日付は 1 つにまとめる（「何が」は「・」でつなぐ）。
 */
export function pickStarts(raw: readonly { date: string; what: string }[]): {
  starts: Start[];
  dropped: string[];
} {
  const dropped: string[] = [];
  const byDate = new Map<string, string[]>();
  for (const { date, what } of raw) {
    const d = date.trim();
    if (!isRealDate(d)) {
      dropped.push(d);
      continue;
    }
    const list = byDate.get(d) ?? [];
    const w = what.replace(/\s+/g, " ").trim();
    if (w && !list.includes(w)) list.push(w);
    byDate.set(d, list);
  }
  const dates = [...byDate.keys()].sort();
  const starts = dates.map((date) => {
    const what = (byDate.get(date) ?? []).join("・");
    return what ? { date, what } : { date };
  });
  return { starts, dropped };
}

// ── API ───────────────────────────────────────────────

type Tokens = Omit<Usage, "usd">;

export function costOf(u: Tokens, model: string): number {
  const p = PRICES[model] ?? UNKNOWN_PRICE;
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

type RawUsage = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  model?: string | null;
  type?: string;
};

/**
 * 1 回の応答の費用。拒否で別のモデルに回ったときは、断ったモデルの分も払う
 * （usage.iterations が試したモデルごとの正。top-level の usage は最後のモデルの分だけ）
 */
export function usageOf(
  usage: RawUsage & { iterations?: RawUsage[] | null },
  model: string
): Usage {
  const parts =
    usage.iterations && usage.iterations.length > 0
      ? usage.iterations
      : [usage];
  let total: Usage = { ...ZERO };
  for (const p of parts) {
    const t: Tokens = {
      input: p.input_tokens ?? 0,
      output: p.output_tokens ?? 0,
      cacheWrite: p.cache_creation_input_tokens ?? 0,
      cacheRead: p.cache_read_input_tokens ?? 0,
    };
    // 試したモデルが書かれていなければ、最初の試し（主のモデル）以外は高い単価で数える
    const m =
      p.model ?? (parts.length === 1 || p === parts[0] ? model : "unknown");
    total = addUsage(total, { ...t, usd: costOf(t, m) });
  }
  return total;
}

/** 応答の本文。途中で別のモデルに回ったら、最後の切り替え（fallback ブロック）より後だけを読む */
export function finalText(content: { type: string; text?: string }[]): string {
  let start = 0;
  content.forEach((b, i) => {
    if (b.type === "fallback") start = i + 1;
  });
  return content
    .slice(start)
    .map((b) => (b.type === "text" ? (b.text ?? "") : ""))
    .join("");
}

/** 続けても無駄な失敗（残高・認証・権限・混雑）。全体を止めて Issue に書く */
export class StopError extends Error {}

/** API の失敗を、全体を止めるもの（StopError）とその議案だけのものに分ける */
export function classifyApiError(e: unknown): Error {
  if (!(e instanceof Anthropic.APIError)) {
    // ID 連携でトークンを交換できない（ルール・組織の ID 違い、トークン切れ等）＝どの議案でも同じなので全体を止める
    // SDK は name を明示で付ける（圧縮されても残る）。トークンのファイルを読めない場合も同じく止める
    if (
      e instanceof Anthropic.AnthropicError &&
      (e.name === "WorkloadIdentityError" ||
        /identity token file/i.test(e.message))
    ) {
      return new StopError(`ID 連携でトークンを取れない: ${e.message}`);
    }
    return e instanceof Error ? e : new Error(String(e));
  }
  const msg = `${e.status ?? ""} ${e.message}`.trim();
  const type = (e as { type?: string }).type ?? "";
  // 402 billing_error、または残高不足の 400（「credit balance is too low」）
  if (
    e.status === 402 ||
    type === "billing_error" ||
    /credit balance/i.test(e.message)
  ) {
    return new StopError(`API の残高が足りない（利用枠を使い切った）: ${msg}`);
  }
  if (e instanceof Anthropic.AuthenticationError) {
    return new StopError(`API の認証が通らない: ${msg}`);
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return new StopError(`API の権限が無い: ${msg}`);
  }
  if (e instanceof Anthropic.RateLimitError) {
    return new StopError(`API の利用上限（レート）に当たった: ${msg}`);
  }
  // 混雑・障害（応答の途中で来たときは HTTP の状態が無いので、種類でも見る）
  if (
    e instanceof Anthropic.InternalServerError ||
    e.status === 529 ||
    type === "overloaded_error" ||
    type === "api_error" ||
    /overloaded/i.test(e.message)
  ) {
    return new StopError(`API が混雑・障害で応えない: ${msg}`);
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return new StopError(`API に繋がらない: ${msg}`);
  }
  return new Error(`API エラー: ${msg}`);
}

type Request = {
  system: Anthropic.Beta.Messages.BetaTextBlockParam[];
  messages: Anthropic.Beta.Messages.BetaMessageParam[];
};

/** 資料：議案の情報と本文の文字。本文が化けた PDF なら、その PDF も付ける */
export type Material = { text: string; pdf?: string };

/** 1 議案の「決まり（system）＋資料」を先頭に固定し、そのあとに書く／直す指示を足した依頼 */
export function buildRequest(
  system: string,
  material: Material,
  task: string
): Request {
  const pdf: Anthropic.Beta.Messages.BetaContentBlockParam[] = material.pdf
    ? [
        {
          type: "document",
          source: {
            type: "base64",
            media_type: "application/pdf",
            data: material.pdf,
          },
          title: "議案 PDF",
        },
      ]
    : [];
  return {
    system: [{ type: "text", text: system }],
    messages: [
      {
        role: "user",
        content: [
          ...pdf,
          // ここまで（system＋資料）をキャッシュ。直す回は資料をキャッシュから読む
          {
            type: "text",
            text: material.text,
            cache_control: { type: "ephemeral" },
          },
          { type: "text", text: task },
        ],
      },
    ],
  };
}

async function ask(
  client: Anthropic,
  req: Request,
  schema: ReturnType<typeof draftSchema>
): Promise<{ draft: Draft; usage: Usage }> {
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
          format: { type: "json_schema", schema },
        },
        ...req,
      })
      .finalMessage();
  } catch (e) {
    throw classifyApiError(e);
  }
  const usage = usageOf(message.usage as never, MODEL);
  if (message.stop_reason === "refusal") {
    throw Object.assign(new Error("モデルが書くのを断った（refusal）"), {
      usage,
    });
  }
  if (message.stop_reason === "max_tokens") {
    throw Object.assign(new Error("出力が長すぎて途中で切れた"), { usage });
  }
  let draft: Draft;
  try {
    draft = JSON.parse(finalText(message.content as never)) as Draft;
  } catch {
    throw Object.assign(new Error("答えが JSON として読めない"), { usage });
  }
  return { draft, usage };
}

/**
 * GitHub Actions の ID トークンを取り直して ANTHROPIC_IDENTITY_TOKEN_FILE に書く（ID 連携）。
 * トークンは数分で切れ、SDK は交換のたびにこのファイルを読むので、API を呼ぶ前に毎回新しくする。
 * Actions の外（試験・手元）では何もしない。
 */
export async function refreshIdentityToken(): Promise<void> {
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const bearer = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  const file = process.env.ANTHROPIC_IDENTITY_TOKEN_FILE;
  if (!url || !bearer || !file) return;
  const u = new URL(url);
  u.searchParams.set("audience", "https://api.anthropic.com");
  // 取れないときはどの議案でも同じなので、全体を止める（議案の失敗として数えない）
  let value: string | undefined;
  try {
    const res = await fetch(u, {
      headers: { Authorization: `bearer ${bearer}` },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    value = ((await res.json()) as { value?: string }).value;
  } catch (e) {
    throw new StopError(
      `GitHub の ID トークンを取れない: ${e instanceof Error ? e.message : e}`
    );
  }
  if (!value) throw new StopError("GitHub の ID トークンが空");
  const tmp = `${file}.new`;
  try {
    await writeFile(tmp, value, { mode: 0o600 });
    await rename(tmp, file);
  } catch (e) {
    throw new StopError(
      `ID トークンをファイルに書けない: ${e instanceof Error ? e.message : e}`
    );
  }
}

/** 書く回の入力トークン（無料の count_tokens）。上限を超えそうな議案を、払う前に止める */
async function countInput(client: Anthropic, req: Request): Promise<number> {
  await refreshIdentityToken();
  try {
    const r = await client.messages.countTokens({
      model: MODEL,
      system: req.system,
      messages: req.messages as Anthropic.Messages.MessageParam[],
    });
    return r.input_tokens;
  } catch (e) {
    throw classifyApiError(e);
  }
}

/** 書く回（キャッシュに書く）＋直す回（キャッシュを読む）の見積もり。多めに出す */
export function estimateUsd(promptTokens: number): number {
  const p = PRICES[MODEL] ?? UNKNOWN_PRICE;
  const draftIn = EXPECTED_OUTPUT;
  return (
    (promptTokens * p.cacheWrite +
      promptTokens * p.cacheRead +
      draftIn * p.input +
      2 * EXPECTED_OUTPUT * p.output) /
    1e6
  );
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
}

export function materialOf(
  bill: ScrapedBill,
  sessionName: string,
  source: Source
): Material {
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
  const info = `<議案の情報>\n${JSON.stringify(meta, null, 2)}\n</議案の情報>`;
  if (source.pdf) {
    // 本文は添付の PDF。「内容」の文は本文の代わりにしない（写しの確認にだけ使う）
    return {
      text: `<資料>\n${info}\n<議案の本文>\nこのメッセージの先頭に添付した PDF（議案 PDF）が本文です。この PDF から取り出せる文字は化けている（ハングルなどの別の字になり、数字も消えている）ので使わず、ページの見た目から読んでください。数・金額・日付は、表の見た目から一字一句確かめてください。\n</議案の本文>\n</資料>`,
      pdf: source.pdf,
    };
  }
  return {
    text: `<資料>\n${info}\n<議案の本文>\n${source.text}\n</議案の本文>\n</資料>`,
  };
}

/** 書く → 直す → 確かめる → 2 ファイルに書く。費用はどの段で失敗しても数える */
async function writeOne(
  client: Anthropic,
  system: string,
  material: Material,
  t: Target,
  bill: ScrapedBill,
  sourceText: string,
  prompts: { write: string; check: string },
  tags: readonly Tag[],
  spent: (u: Usage) => void
): Promise<{
  check: string;
  tags: string[];
  starts: Start[];
  wards: string[];
  warnings: string[];
}> {
  const schema = draftSchema(tags);
  const call = async (task: string) => {
    await refreshIdentityToken();
    try {
      const r = await ask(client, buildRequest(system, material, task), schema);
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
        {
          normal: first.normal,
          hard: first.hard,
          tags: first.tags,
          starts: first.starts,
          wards: first.wards,
        },
        null,
        2
      ),
    })
  );

  const warnings: string[] = [];
  // テーマは要約を止める理由にしない（合わなければ PR で人が直す）。そろわなかったことだけ書く
  const { picked, dropped } = pickTags(
    Array.isArray(checked.tags) ? checked.tags : [],
    tags
  );
  if (picked.length === 0) warnings.push("テーマを選べなかった（人が付ける）");
  if (dropped.length > 0) {
    warnings.push(
      `テーマを ${MAX_TAGS_PER_BILL} つまでにそろえた（外した：${safeLine(dropped.join("、"), 80)}）`
    );
  }
  const { starts, dropped: badDates } = pickStarts(
    Array.isArray(checked.starts) ? checked.starts : []
  );
  if (badDates.length > 0) {
    warnings.push(
      `始まる日の形が違うので外した：${safeLine(badDates.join("、"), 80)}`
    );
  }
  // 区も止める理由にしない（一覧に無い名前は外して知らせる）
  const { picked: wards, dropped: badWards } = pickWards(
    Array.isArray(checked.wards) ? checked.wards : []
  );
  if (badWards.length > 0) {
    warnings.push(
      `区の一覧に無い名前を外した：${safeLine(badWards.join("、"), 80)}`
    );
  }
  const bodies: [string, string][] = [];
  for (const [level, value] of [
    ["normal", checked.normal],
    ["hard", checked.hard],
  ] as const) {
    const rel = `data/yokohama/contents/${t.slug}/${t.billNumber}.${level}.md`;
    const body =
      level === "normal"
        ? toContentFile(value, picked, starts, wards)
        : toContentFile(value);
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
  return {
    check: safeLine(checked.note.trim().split("\n").at(-1) ?? "", 160),
    tags: picked,
    starts,
    wards,
    warnings,
  };
}

// ── main ──────────────────────────────────────────────

function arg(argv: string[], name: string): string | null {
  const i = argv.indexOf(name);
  return i >= 0 ? (argv[i + 1] ?? null) : null;
}

function positive(argv: string[], name: string, fallback: string): number {
  const v = Number(arg(argv, name) ?? fallback);
  if (!Number.isFinite(v) || v <= 0)
    throw new Error(`${name} は正の数で指定してください`);
  return v;
}

/** clientOptions は試験で偽のサーバーに向けるときだけ渡す（本番はキーを環境変数から読む） */
export async function run(
  args: string[],
  clientOptions: ConstructorParameters<typeof Anthropic>[0] = {}
) {
  const [cmd, ...argv] = args;
  const sessions = await readSessions(sessionsDir);
  const stateFile = arg(argv, "--state");
  const state = await readState(stateFile);

  if (cmd === "plan") {
    const limit = Number(arg(argv, "--limit") ?? "5");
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
    const skip = new Set(
      Object.entries(state.failures)
        .filter(([, f]) => f.count >= MAX_FAILURES)
        .map(([k]) => k)
    );
    const targets = selectTargets(sessions, existing, limit, slug, skip);
    await writeFile(out, `${JSON.stringify(targets, null, 2)}\n`);
    if (skip.size > 0) {
      console.log(
        `${MAX_FAILURES} 回書けなかったので選ばない議案 ${skip.size} 件`
      );
    }
    console.log(`要約を書く議案 ${targets.length} 件`);
    for (const t of targets) console.log(`  ${t.key}`);
    return;
  }

  if (cmd === "write") {
    const planFile = arg(argv, "--plan");
    const reportFile = arg(argv, "--report");
    if (!planFile || !reportFile || !stateFile) {
      throw new Error("--plan と --state と --report が要ります");
    }
    const maxUsd = positive(argv, "--max-usd", "3");
    const periodMax = positive(argv, "--period-max-usd", "100");
    const periodDay = positive(argv, "--period-day", "26");
    if (!Number.isInteger(periodDay) || periodDay > 28) {
      throw new Error("--period-day は 1〜28 の整数で指定してください");
    }
    if (!PRICES[MODEL]) throw new Error(`単価の分からないモデルです: ${MODEL}`);

    const targets = JSON.parse(await readFile(planFile, "utf8")) as Target[];
    const bySlug = new Map(sessions.map((s) => [s.slug, s]));
    const before = spentSince(state, periodStart(new Date(), periodDay));
    const report: Report = {
      model: MODEL,
      done: [],
      failed: [],
      stopped: null,
      pending: [],
      budget: null,
      total: { ...ZERO },
      periodUsd: before,
    };
    // 今回使ってよい額＝1 回の上限と、期間の残りの小さい方
    const allowance = Math.min(maxUsd, periodMax - before);
    const startedAt = new Date().toISOString();
    const save = async () => {
      report.periodUsd = before + report.total.usd;
      await writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`);
      const spend = state.spend.filter((s) => s.at !== startedAt);
      if (report.total.usd > 0)
        spend.push({ at: startedAt, usd: report.total.usd });
      // 古い記録は 100 日で捨てる
      const keepFrom = Date.now() - 100 * 86400 * 1000;
      state.spend = spend.filter((s) => new Date(s.at).getTime() >= keepFrom);
      await writeFile(stateFile, `${JSON.stringify(state, null, 2)}\n`);
    };

    const client = new Anthropic({ maxRetries: 3, ...clientOptions });
    const tags = await readTags(tagsFile);
    const system = fill(
      await readFile(path.join(promptDir, "system.md"), "utf8"),
      { TAGS: tagGuide(tags), WARDS: WARDS.join("、") }
    );
    const prompts = {
      write: await readFile(path.join(promptDir, "write.md"), "utf8"),
      check: `${await readFile(path.join(promptDir, "check.md"), "utf8")}\n<下書き>\n{{DRAFT}}\n</下書き>\n`,
    };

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
      let usage: Usage = { ...ZERO };
      const spent = (u: Usage) => {
        usage = addUsage(usage, u);
        report.total = addUsage(report.total, u);
      };
      try {
        const source = await loadSource(t, bill, cache);
        const material = materialOf(bill, session.name, source);
        const promptTokens = await countInput(
          client,
          buildRequest(system, material, prompts.write)
        );
        if (promptTokens > MAX_PROMPT_TOKENS) {
          throw new Error(
            `資料が大きすぎる（${promptTokens} トークン・上限 ${MAX_PROMPT_TOKENS}）。人が書く`
          );
        }
        const estimate = estimateUsd(promptTokens);
        if (report.total.usd + estimate > allowance) {
          // 決めた上限で止まるのはふつうの動き（1 件も書けなかったときだけ workflow が Issue にする）。残りは次の実行で書く
          report.budget = `今回使える $${allowance.toFixed(2)}（1 回の上限 $${maxUsd}・期間の上限 $${periodMax} のうち使用済み $${before.toFixed(2)}）を、次の議案の見積もり $${estimate.toFixed(2)} で超えるので止めた。残り ${targets.length - i} 件は次の実行で`;
          console.log(report.budget);
          break;
        }
        const r = await writeOne(
          client,
          system,
          material,
          t,
          bill,
          source.text,
          prompts,
          tags,
          spent
        );
        if (source.pdf) {
          // 人が PR で見分けられるように。写しの確認も「内容」の文とだけ比べている
          r.warnings.unshift(
            "PDF の文字が化けるので PDF をそのまま読ませた（金額はページの見た目から読んだ・写しの機械の確認は市の「内容」の文とだけ比べた）"
          );
        }
        report.done.push({ key: t.key, ...r, usage });
        delete state.failures[t.key];
        console.log(
          `書いた ${t.key}　$${usage.usd.toFixed(3)}（入力 ${promptTokens}・キャッシュ読み ${usage.cacheRead}）　${r.check}`
        );
      } catch (e) {
        const reason = safeLine(
          e instanceof Error ? e.message : String(e),
          300
        );
        if (e instanceof StopError) {
          report.stopped = reason;
          report.pending = targets.slice(i).map((x) => x.key);
          console.error(`止めました（${t.key}）: ${reason}`);
          break;
        }
        report.failed.push({ key: t.key, reason });
        state.failures[t.key] = {
          count: (state.failures[t.key]?.count ?? 0) + 1,
          reason,
        };
        console.error(`書けなかった ${t.key}: ${reason}`);
      }
      await save();
    }
    await save();
    console.log(
      `書いた ${report.done.length}・書けなかった ${report.failed.length}・残り ${report.pending.length}・今回 $${report.total.usd.toFixed(2)}・期間の合計 $${report.periodUsd.toFixed(2)}（${MODEL}）`
    );
    return;
  }

  if (cmd === "reset-failures") {
    if (!stateFile) throw new Error("--state が要ります");
    state.failures = {};
    await writeFile(stateFile, `${JSON.stringify(state, null, 2)}\n`);
    console.log("書けなかった回数を消しました");
    return;
  }

  throw new Error("usage: summarize plan|write|reset-failures ...");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
