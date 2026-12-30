/**
 * data/yokohama の JSON と要約から、Neon に書く行（会期・議案・要約・テーマ）を作る。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-sync <出力先.json>
 *
 * 出力は neon/sync.sql が psql の変数として読み、1 つのトランザクションで反映する。
 * リポジトリの JSON が正なので、ここに無い会期・議案は Neon から消える。
 */
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SessionPeriod } from "./parse-schedule";
import { mapResultToStatus } from "./parse-session";
import { MAX_TAGS_PER_BILL, readTags, type Tag, tagLabel } from "./tags";
import type { ScheduleFile, ScrapedBill, ScrapedSession } from "./types";
import { WARDS } from "./wards";

// 名前空間（この値を変えると全行の id が変わるので変えない）
const NAMESPACE = "2f7d4b5e-6c1a-4e8b-9d3f-1a2b3c4d5e6f";
const CARRIED_OVER = "前の会期からの継続";

/** RFC 4122 の UUID v5（SHA-1）。同じ鍵からはいつも同じ id になる */
export function uuidV5(name: string, namespace = NAMESPACE): string {
  const ns = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const hash = createHash("sha1")
    .update(Buffer.concat([ns, Buffer.from(name, "utf8")]))
    .digest();
  const b = hash.subarray(0, 16);
  b[6] = (b[6] & 0x0f) | 0x50;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export type SessionRow = {
  id: string;
  slug: string;
  name: string;
  start_date: string;
  end_date: string | null;
  council_url: string;
  is_active: boolean;
};

export type BillRow = {
  id: string;
  council_session_id: string;
  bill_number: string;
  name: string;
  status: ReturnType<typeof mapResultToStatus>;
  status_note: string | null;
  pdf_url: string | null;
  published_at: string | null;
};

export type DifficultyLevel = "normal" | "hard";
const LEVELS: DifficultyLevel[] = ["normal", "hard"];

export type ContentRow = {
  id: string;
  bill_id: string;
  difficulty_level: DifficultyLevel;
  title: string;
  summary: string;
  content: string;
};

/** data/yokohama/contents/<slug>/<議案番号>.<normal|hard>.md の 1 枚 */
export type ContentFile = {
  slug: string;
  billNumber: string;
  level: DifficultyLevel;
  title: string;
  summary: string;
  content: string;
  /** テーマの名前（normal にだけ書く。無ければ空） */
  tags: string[];
  /** 始まる日（normal にだけ書く。無ければ空） */
  starts: Start[];
  /** 議案の場所のある区（normal にだけ書く。市の並びの順。無ければ空） */
  wards: string[];
};

/**
 * 議案の中身が始まる日（施行日・適用の日など）。日付の決まっているものだけ
 * （「公布の日から」のように日付の決まっていないものは書かない）。
 */
export type Start = {
  /** YYYY-MM-DD */
  date: string;
  /** 議案の一部だけがその日からのとき、何がか（短く）。議案の全部なら書かない */
  what?: string;
};

const START_SEPARATOR = " / ";

/** 実在する日付か（2027-02-30 などを通さない） */
export function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/**
 * 先頭の starts: の行を読む。形は「2027-04-01 占用料 / 2027-01-01 教員の加算」
 * （日付・空白・何が。何がは無くてよい。「 / 」で区切る）。日付の順に並べる。
 */
export function parseStarts(line: string, where: string): Start[] {
  const parts = line.split(START_SEPARATOR).map((part) => part.trim());
  if (parts.every((part) => part === "")) {
    throw new Error(`starts: の行がありますが、日付が空です: ${where}`);
  }
  if (parts.some((part) => part === "")) {
    throw new Error(`starts: に空の区切りがあります: ${line}（${where}）`);
  }
  const starts = parts.map((part) => {
    const m = part.match(/^(\S+)(?:\s+(.+))?$/);
    const date = m?.[1] ?? "";
    if (!isRealDate(date)) {
      throw new Error(
        `starts: の日付の形が違います（YYYY-MM-DD）: ${part}（${where}）`
      );
    }
    const what = m?.[2]?.trim();
    return what ? { date, what } : { date };
  });
  const dates = starts.map((s) => s.date);
  if (new Set(dates).size !== dates.length) {
    throw new Error(
      `starts: に同じ日付が 2 回あります（何がは「・」でつなぐ）: ${line}（${where}）`
    );
  }
  return [...starts].sort((a, b) => a.date.localeCompare(b.date));
}

/** starts: の行の中身を書く（parseStarts の逆） */
export function formatStarts(starts: readonly Start[]): string {
  return starts
    .map((s) =>
      s.what ? `${s.date} ${s.what.replaceAll(START_SEPARATOR, "・")}` : s.date
    )
    .join(START_SEPARATOR);
}

/**
 * 先頭の wards: の行を読む。形は「中区, 西区」（「,」か「、」で区切る）。
 * 区の一覧（wards.json）に無い名前・重複・市の並びと違う順は止める（サイトはこの順で出す）。
 */
export function parseWardsLine(line: string, where: string): string[] {
  const wards = line
    .split(/[,、]/)
    .map((w) => w.trim().normalize("NFC"))
    .filter(Boolean);
  if (wards.length === 0) {
    throw new Error(`wards: の行がありますが、区が空です: ${where}`);
  }
  const unknown = wards.filter((w) => !WARDS.includes(w));
  if (unknown.length > 0) {
    throw new Error(
      `wards: に横浜市の区でない名前があります: ${unknown.join("、")}（${where}）`
    );
  }
  const ordered = WARDS.filter((w) => wards.includes(w));
  if (ordered.length !== wards.length) {
    throw new Error(`wards: に同じ区が 2 回あります: ${line}（${where}）`);
  }
  if (ordered.join() !== wards.join()) {
    throw new Error(
      `wards: は市の並びの順に書きます（${ordered.join(", ")}）: ${where}`
    );
  }
  if (ordered.length === WARDS.length) {
    throw new Error(
      `wards: にすべての区があります（市の全体の議案には書かない）: ${where}`
    );
  }
  return ordered;
}

export type TagRow = {
  id: string;
  label: string;
  description: string;
  featured_priority: number | null;
};

export type BillTagRow = { bill_id: string; tag_id: string };

export type SyncPayload = {
  sessions: SessionRow[];
  bills: BillRow[];
  contents: ContentRow[];
  /** テーマの一覧を渡したときだけ付ける（無ければ sync.sql はテーマに触れない） */
  tags?: TagRow[];
  bill_tags?: BillTagRow[];
};

/**
 * 要約の Markdown を読む。先頭は次の形だけを受け付ける（それ以外は止める）：
 *   ---
 *   title: …
 *   summary: …
 *   tags: 子育て・教育, 福祉・医療   ← 無くてよい（テーマ。「,」か「、」で区切る）
 *   starts: 2027-04-01 占用料 / 2027-01-01   ← 無くてよい（始まる日。parseStarts）
 *   wards: 中区, 西区   ← 無くてよい（場所のある区。parseWardsLine）
 *   ---
 */
export function parseContentFile(
  text: string,
  where: string
): Pick<
  ContentFile,
  "title" | "summary" | "content" | "tags" | "starts" | "wards"
> {
  const m = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .match(
      /^---\ntitle: (.+)\nsummary: (.+)\n(?:tags:(.*)\n)?(?:starts:(.*)\n)?(?:wards:(.*)\n)?---\n([\s\S]*)$/
    );
  if (!m) throw new Error(`要約の先頭の形が違います: ${where}`);
  const [title, summary, content] = [m[1].trim(), m[2].trim(), m[6].trim()];
  if (!title || !summary || !content) {
    throw new Error(`要約の title・summary・本文のどれかが空です: ${where}`);
  }
  const tags =
    m[3] === undefined
      ? []
      : m[3]
          .split(/[,、]/)
          .map((t) => t.trim().normalize("NFC"))
          .filter(Boolean);
  if (m[3] !== undefined && tags.length === 0) {
    throw new Error(`tags: の行がありますが、テーマが空です: ${where}`);
  }
  const starts = m[4] === undefined ? [] : parseStarts(m[4], where);
  const wards = m[5] === undefined ? [] : parseWardsLine(m[5], where);
  return { title, summary, content, tags, starts, wards };
}

/** 会期の最初の提出日（並べ替えと start_date に使う） */
function firstDate(s: ScrapedSession): string {
  const first = s.bills
    .map((b) => b.submittedOn)
    .filter((d): d is string => d !== null)
    .sort()[0];
  if (!first) throw new Error(`提出日が 1 件も無い会期です: ${s.slug}`);
  return first;
}

const toJstMidnight = (date: string | null) =>
  date ? `${date}T00:00:00+09:00` : null;

/**
 * 会期を時間の順に並べ、各会期の各議案が Neon のどの行（最初に出た会期の鍵 slug:番号）に当たるかを決める。
 * 継続審査の議案・請願は、前の会期の「継続審査」の行に当たる（番号は年度ごとに振り直すので「年度＋番号」で探す）。
 * 前の会期に元の行が無いもの（閉会中に受け付けた請願など）は、その会期の鍵のまま。
 */
export function resolveBillRows(sessions: ScrapedSession[]): {
  ordered: ScrapedSession[];
  rowKeyOf: Map<ScrapedBill, string>;
} {
  // 臨時会（r03-r1 など）も時間の順に並ぶよう、slug でなく最初の提出日で並べる
  const ordered = [...sessions].sort(
    (a, b) =>
      firstDate(a).localeCompare(firstDate(b)) || a.slug.localeCompare(b.slug)
  );
  if (ordered.length === 0) {
    // 空の payload を流すと Neon の議案が全部消えるので止める
    throw new Error("会期のファイルが 1 つもありません");
  }
  const rowKeyOf = new Map<ScrapedBill, string>();
  // 継続審査で結果待ちの行（鍵は「年度:番号」→ 行の鍵）
  const pending = new Map<string, string>();
  for (const session of ordered) {
    const sessionFy = fiscalYear(firstDate(session));
    for (const bill of session.bills) {
      const carried = bill.submitter === CARRIED_OVER;
      // 前の年度から来たものは番号に「令和N年度」が付く
      const pendingKey = `${carried ? (fiscalYearOfNumber(bill.billNumber) ?? sessionFy) : sessionFy}:${stripFiscalYear(bill.billNumber)}`;
      const original = carried ? pending.get(pendingKey) : undefined;
      if (original) {
        rowKeyOf.set(bill, original);
        if (
          bill.result !== null &&
          mapResultToStatus(bill.result) !== "in_committee"
        ) {
          pending.delete(pendingKey);
        }
        continue;
      }
      rowKeyOf.set(bill, bill.key);
      if (mapResultToStatus(bill.result) === "in_committee") {
        pending.set(pendingKey, bill.key);
      }
    }
  }
  return { ordered, rowKeyOf };
}

/**
 * 継続した議案・請願は、前の会期の「継続審査」の行に最終の結果を書き、重複の行は作らない。
 * 前の会期に元の行が無いもの（閉会中に受け付けた請願など）は、その会期の行として残す。
 */
export function buildSyncPayload(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[] = [],
  tags?: Tag[],
  /** 会期の初日・最終日（schedule.json）。無い会期は議案の提出日から目安を作る */
  periods: Record<string, SessionPeriod> = {}
): SyncPayload {
  const { ordered, rowKeyOf } = resolveBillRows(sessions);
  const latestSlug = ordered.at(-1)?.slug;

  const sessionRows: SessionRow[] = [];
  const billRows = new Map<string, BillRow>();

  ordered.forEach((session) => {
    const sessionId = uuidV5(`session:${session.slug}`);
    const dates = session.bills
      .map((b) => b.submittedOn)
      .filter((d): d is string => d !== null)
      .sort();
    const period = periods[session.slug];
    sessionRows.push({
      id: sessionId,
      slug: session.slug,
      name: session.name,
      // 市会の日程のページの会期。無ければ議案の提出日を目安にする
      // （議案は会期の途中の本会議でも出るので、最初の提出日は初日と限らない）
      start_date: period?.start ?? dates[0],
      end_date:
        period?.end ??
        (session.slug === latestSlug ? null : (dates.at(-1) ?? null)),
      council_url: session.sourceUrl,
      is_active: false,
    });

    for (const bill of session.bills) {
      const key = rowKeyOf.get(bill) as string;
      const original = key === bill.key ? undefined : billRows.get(key);
      if (original) {
        // 臨時会をはさんでも、何度継続しても、最初の行に最新の結果を書く
        applyResult(original, bill);
        continue;
      }
      billRows.set(bill.key, toBillRow(bill, sessionId));
    }
  });

  const contents = buildContentRows(billRows, contentFiles);
  const active = findActiveSession(
    sessionRows,
    [...billRows.values()],
    contents
  );
  if (active) active.is_active = true;

  return {
    sessions: sessionRows,
    bills: [...billRows.values()],
    contents,
    ...(tags ? buildTagRows(billRows, contentFiles, tags) : {}),
  };
}

/**
 * トップに出す回：載せている（要約のある）議案がある、いちばん新しい回。
 * 新しい議案は要約より先に入るので、いちばん新しい回をそのまま選ぶと、
 * 最初の要約ができるまでトップから議案の欄が消える。要約がどこにも無ければ、いちばん新しい回
 */
function findActiveSession(
  sessions: SessionRow[],
  bills: BillRow[],
  contents: ContentRow[]
): SessionRow | undefined {
  const summarized = new Set(contents.map((c) => c.bill_id));
  const shown = new Set(
    bills.filter((b) => summarized.has(b.id)).map((b) => b.council_session_id)
  );
  return (
    [...sessions].reverse().find((s) => shown.has(s.id)) ?? sessions.at(-1)
  );
}

export const tagId = (name: string) => uuidV5(`tag:${name}`);

/**
 * テーマの行と、議案とテーマのつながりの行を作る。テーマは normal の要約の先頭にだけ書く
 * （hard に書くと、どちらが正か分からなくなるので止める）。
 */
function buildTagRows(
  billRows: Map<string, BillRow>,
  files: ContentFile[],
  tags: Tag[]
): Pick<SyncPayload, "tags" | "bill_tags"> {
  const known = new Set(tags.map((t) => t.name));
  const billTags: BillTagRow[] = [];
  for (const f of files) {
    const where = `${f.slug}/${f.billNumber}.${f.level}.md`;
    if (f.tags.length === 0) continue;
    if (f.level !== "normal") {
      throw new Error(
        `テーマ（tags:）は normal の要約にだけ書きます: ${where}`
      );
    }
    const unknown = f.tags.filter((t) => !known.has(t));
    if (unknown.length > 0) {
      throw new Error(
        `テーマの一覧（data/yokohama/tags.json）に無いテーマです: ${unknown.join("、")}（${where}）`
      );
    }
    if (new Set(f.tags).size !== f.tags.length) {
      throw new Error(`テーマが重複しています: ${where}`);
    }
    if (f.tags.length > MAX_TAGS_PER_BILL) {
      throw new Error(
        `テーマは ${MAX_TAGS_PER_BILL} つまでです（${f.tags.length} つある）: ${where}`
      );
    }
    // 議案があることは buildContentRows で確かめ済み
    const bill = billRows.get(`${f.slug}:${f.billNumber}`) as BillRow;
    for (const t of f.tags)
      billTags.push({ bill_id: bill.id, tag_id: tagId(t) });
  }
  return {
    tags: tags.map((t) => ({
      id: tagId(t.name),
      label: tagLabel(t),
      description: t.description,
      featured_priority: t.featuredPriority ?? null,
    })),
    bill_tags: billTags,
  };
}

/**
 * 要約の行を作る。サイトは難易度ごとに要約のある議案だけを出すので、
 * normal と hard は必ず両方そろえる（片方だけだと、その表示で議案が消える）。
 */
function buildContentRows(
  billRows: Map<string, BillRow>,
  files: ContentFile[]
): ContentRow[] {
  const byBill = new Map<string, Map<DifficultyLevel, ContentFile>>();
  for (const f of files) {
    const key = `${f.slug}:${f.billNumber}`;
    if (!billRows.has(key)) {
      // 番号の打ち間違いや、前の会期の行にまとめた継続の議案に書いたもの
      throw new Error(
        `要約に対応する議案がありません: ${key}.${f.level}.md（番号の打ち間違いか、継続の議案なら最初に出た会期のフォルダに置く）`
      );
    }
    if (f.level !== "normal" && f.starts.length > 0) {
      throw new Error(
        `始まる日（starts:）は normal の要約にだけ書きます: ${key}.${f.level}.md`
      );
    }
    if (f.level !== "normal" && f.wards.length > 0) {
      throw new Error(
        `区（wards:）は normal の要約にだけ書きます: ${key}.${f.level}.md`
      );
    }
    const levels = byBill.get(key) ?? new Map<DifficultyLevel, ContentFile>();
    if (levels.has(f.level))
      throw new Error(`要約が重複しています: ${key}.${f.level}`);
    levels.set(f.level, f);
    byBill.set(key, levels);
  }
  const rows: ContentRow[] = [];
  for (const [key, levels] of byBill) {
    const missing = LEVELS.filter((l) => !levels.has(l));
    if (missing.length > 0) {
      throw new Error(
        `要約が片方だけです（${missing.join("・")} が無い）: ${key}`
      );
    }
    const bill = billRows.get(key) as BillRow;
    for (const level of LEVELS) {
      const f = levels.get(level) as ContentFile;
      rows.push({
        id: uuidV5(`content:${key}:${level}`),
        bill_id: bill.id,
        difficulty_level: level,
        title: f.title,
        summary: f.summary,
        content: f.content,
      });
    }
  }
  return rows;
}

/** 年度（4 月始まり）。2026-02-10 → 2025 */
export function fiscalYear(date: string): number {
  const [y, m] = date.split("-").map(Number);
  return m >= 4 ? y : y - 1;
}

/** 「令和6年度請願第24号」→ 2024。年度の付かない番号は null */
export function fiscalYearOfNumber(number: string): number | null {
  const m = number.match(/^令和(\d+|元)年度/);
  if (!m) return null;
  return 2018 + (m[1] === "元" ? 1 : Number(m[1]));
}

export function stripFiscalYear(number: string): string {
  return number.replace(/^令和(\d+|元)年度/, "");
}

function statusNote(bill: ScrapedBill): string | null {
  const parts: string[] = [];
  // 列挙型にそのまま当てはまらない表記は原文を残す（サイトの札はこれを見て言葉を選ぶ）
  if (
    bill.result &&
    /撤回|取り下げ|取下げ|附帯意見|継続|答申|追認|認定|同意|承認/.test(
      bill.result
    )
  ) {
    parts.push(bill.result);
  }
  for (const a of bill.amendments) {
    parts.push(
      `修正の動議${a.proposers ? `（${a.proposers}）` : ""}：${a.result ?? "結果未記入"}`
    );
  }
  return parts.length > 0 ? parts.join("／") : null;
}

function toBillRow(bill: ScrapedBill, sessionId: string): BillRow {
  return {
    id: uuidV5(`bill:${bill.key}`),
    council_session_id: sessionId,
    bill_number: bill.billNumber,
    name: bill.name,
    status: mapResultToStatus(bill.result),
    status_note: statusNote(bill),
    pdf_url: bill.pdfUrl,
    published_at: toJstMidnight(bill.submittedOn),
  };
}

function applyResult(row: BillRow, later: ScrapedBill) {
  // 継続先の会期でまだ結果が無いあいだは「継続審査」のままにする
  if (later.result === null) return;
  row.status = mapResultToStatus(later.result);
  const note = statusNote(later);
  row.status_note = [row.status_note, note].filter(Boolean).join("／") || null;
}

export async function readSessions(dir: string): Promise<ScrapedSession[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  return Promise.all(
    files.map(
      async (f) =>
        JSON.parse(await readFile(path.join(dir, f), "utf8")) as ScrapedSession
    )
  );
}

/** contents/<slug>/<議案番号>.<normal|hard>.md を全部読む（フォルダが無ければ空） */
export async function readContentFiles(dir: string): Promise<ContentFile[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  // 知らないものは黙って読み飛ばさずに止める（置き間違いで要約が出ないのを防ぐ）
  const stray = entries.filter((d) => !d.isDirectory()).map((d) => d.name);
  if (stray.length > 0) {
    throw new Error(
      `contents の直下は会期のフォルダだけです: ${stray.join(", ")}`
    );
  }
  const slugs = entries.map((d) => d.name).sort();
  const out: ContentFile[] = [];
  for (const slug of slugs) {
    const files = await readdir(path.join(dir, slug), { withFileTypes: true });
    for (const d of files.sort((a, b) => a.name.localeCompare(b.name))) {
      const name = d.name;
      const m = d.isFile() ? name.match(/^(.+)\.(normal|hard)\.md$/) : null;
      if (!m) {
        throw new Error(
          `要約のファイル名の形が違います（<議案番号>.normal.md か .hard.md）: ${slug}/${name}`
        );
      }
      const text = await readFile(path.join(dir, slug, name), "utf8");
      out.push({
        slug,
        billNumber: m[1].normalize("NFC"),
        level: m[2] as DifficultyLevel,
        ...parseContentFile(text, `${slug}/${name}`),
      });
    }
  }
  return out;
}

/** schedule.json の会期の期間（無ければ空） */
export async function readPeriods(
  file: string
): Promise<Record<string, SessionPeriod>> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
  const periods = (JSON.parse(text) as ScheduleFile).periods ?? {};
  const isDate = (d: unknown) =>
    typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
  for (const [slug, p] of Object.entries(periods)) {
    if (!isDate(p.start) || !isDate(p.end) || p.start > p.end) {
      throw new Error(`schedule.json の会期の日付が違います: ${slug}`);
    }
  }
  return periods;
}

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("usage: build-sync <out.json>");
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../.."
  );
  const payload = buildSyncPayload(
    await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
    await readContentFiles(path.join(repoRoot, "data/yokohama/contents")),
    await readTags(path.join(repoRoot, "data/yokohama/tags.json")),
    await readPeriods(path.join(repoRoot, "data/yokohama/schedule.json"))
  );
  await writeFile(out, JSON.stringify(payload));
  console.log(
    `会期 ${payload.sessions.length}・議案 ${payload.bills.length}・要約 ${payload.contents.length}・テーマ ${payload.tags?.length ?? 0}（付けた数 ${payload.bill_tags?.length ?? 0}） → ${out}`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
