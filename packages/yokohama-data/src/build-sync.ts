/**
 * data/yokohama/sessions/*.json から、Neon に書く行（council_sessions・bills）を作る。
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
import { mapResultToStatus } from "./parse-session";
import type { ScrapedBill, ScrapedSession } from "./types";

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

export type SyncPayload = { sessions: SessionRow[]; bills: BillRow[] };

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
 * 継続した議案・請願は、前の会期の「継続審査」の行に最終の結果を書き、重複の行は作らない。
 * 前の会期に元の行が無いもの（閉会中に受け付けた請願など）は、その会期の行として残す。
 */
export function buildSyncPayload(sessions: ScrapedSession[]): SyncPayload {
  // 臨時会（r03-r1 など）も時間の順に並ぶよう、slug でなく最初の提出日で並べる
  const ordered = [...sessions].sort(
    (a, b) =>
      firstDate(a).localeCompare(firstDate(b)) || a.slug.localeCompare(b.slug)
  );
  const latestSlug = ordered.at(-1)?.slug;

  const sessionRows: SessionRow[] = [];
  const billRows = new Map<string, BillRow>();

  ordered.forEach((session, index) => {
    const sessionId = uuidV5(`session:${session.slug}`);
    const dates = session.bills
      .map((b) => b.submittedOn)
      .filter((d): d is string => d !== null)
      .sort();
    const isActive = session.slug === latestSlug;
    sessionRows.push({
      id: sessionId,
      slug: session.slug,
      name: session.name,
      start_date: dates[0],
      // 終わった会期は最後の提出日を目安にする（閉会日はこのページに無い）
      end_date: isActive ? null : (dates.at(-1) ?? null),
      council_url: session.sourceUrl,
      is_active: isActive,
    });

    const previous = index > 0 ? ordered[index - 1] : null;
    for (const bill of session.bills) {
      if (bill.submitter === CARRIED_OVER && previous) {
        const original = findOriginal(previous, bill);
        if (original) {
          const row = billRows.get(original.key);
          if (row) {
            applyResult(row, bill);
            continue;
          }
        }
      }
      billRows.set(bill.key, toBillRow(bill, sessionId));
    }
  });

  return { sessions: sessionRows, bills: [...billRows.values()] };
}

function stripFiscalYear(number: string): string {
  return number.replace(/^令和(\d+|元)年度/, "");
}

function findOriginal(
  previous: ScrapedSession,
  bill: ScrapedBill
): ScrapedBill | undefined {
  const number = stripFiscalYear(bill.billNumber);
  return previous.bills.find(
    (b) =>
      b.billNumber === number &&
      b.result !== null &&
      mapResultToStatus(b.result) === "in_committee"
  );
}

function statusNote(bill: ScrapedBill): string | null {
  const parts: string[] = [];
  // 列挙型にそのまま当てはまらない表記は原文を残す
  if (
    bill.result &&
    /撤回|取り下げ|取下げ|附帯意見|継続|答申|追認/.test(bill.result)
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

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("usage: build-sync <out.json>");
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../.."
  );
  const payload = buildSyncPayload(
    await readSessions(path.join(repoRoot, "data/yokohama/sessions"))
  );
  await writeFile(out, JSON.stringify(payload));
  console.log(
    `会期 ${payload.sessions.length}・議案 ${payload.bills.length} → ${out}`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
