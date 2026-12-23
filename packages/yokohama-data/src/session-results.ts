/**
 * 定例会ごとの結果のまとめ（結果ごとの議案の数・会派の賛否が分かれた議案の数）。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-session-results
 *
 * 書き出し先：data/yokohama/session-results.json（サイトの定例会の議案一覧が、閉会した回に出す）。
 * 結果の言葉は会期のページの原文（可決・認定・同意・了承・不採択など）。Neon の status は
 * 可決・認定・同意をまとめて approved にしているので、ここでは会期のファイルから数える。
 * 議案は Neon の行と同じに数える（resolveBillRows）：前の回から継続した議案は、元の回の議案として
 * 最後の結果で数える（サイトのその回のページの件数・カードの結果と合う）。
 * 賛否は、議案ページと同じ道筋（buildBillVotes）で議案に当てた採決で数える
 * （賛否一覧の PDF には前の回の決算の採決なども入るので、PDF の数とは合わせない）。
 * 会期や賛否を取り込んだら作り直す（scrape-votes が最後に作り直す。作り直し忘れは
 * session-results.test.ts で止まる）。
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot } from "./bill-starts";
import { type BillVote, buildBillVotes, readVoteFiles } from "./bill-votes";
import { readSessions, resolveBillRows, uuidV5 } from "./build-sync";
import type { ScrapedBill, ScrapedSession, VoteFile } from "./types";

export type ResultRow = {
  label: string;
  count: number;
  /** count のうち、全会一致でなかった議案の数（賛否が分からない議案は入らない） */
  split: number;
  /** 議案の id（会期のページに出た順） */
  bills: string[];
};

export type SessionResult = {
  /** その回の議案の数（Neon の行と同じ数え方） */
  total: number;
  /** 結果の言葉と件数（多い順・同じ数なら会期のページに先に出た順） */
  results: ResultRow[];
  /** 会期のページの議案のうち、本会議の採決の賛否が分かる議案の数（継続審査・結果待ちは数えない） */
  voted: number;
  /** そのうち全会一致でなかった（反対が 1 人でもいた）議案の数 */
  split: number;
};

/** 会期の slug → まとめ */
export type SessionResultsFile = Record<string, SessionResult>;

/** 結果の無い議案（まだ採決していない） */
export const PENDING_LABEL = "結果待ち";

/** 結果の言葉の書き方の揺れをそろえる（「附帯意見を付して可決」→「附帯意見を付し可決」） */
export function normalizeResultLabel(result: string | null): string {
  const label = (result ?? "").normalize("NFKC").replace(/\s+/g, "");
  if (!label) return PENDING_LABEL;
  return label.replace(/付して/g, "付し");
}

/** 議案そのものの採決（main）の、いちばん新しいもの（議案カードの oppositionNote と同じ選び方） */
function lastMainVote(votes: readonly BillVote[]): BillVote | null {
  const main = votes.filter((v) => v.motion === "main");
  if (main.length === 0) return null;
  return main.reduce((a, b) => (b.date > a.date ? b : a));
}

/** その回の議案（継続したものは最後の結果）から、まとめを作る */
export function buildSessionResult(
  bills: readonly ScrapedBill[],
  votesOf: (bill: ScrapedBill) => readonly BillVote[],
  idOf: (bill: ScrapedBill) => string
): SessionResult {
  const rows = new Map<string, ResultRow>();
  let voted = 0;
  let split = 0;
  for (const bill of bills) {
    const label = normalizeResultLabel(bill.result);
    const row = rows.get(label) ?? { label, count: 0, split: 0, bills: [] };
    rows.set(label, row);
    row.count += 1;
    row.bills.push(idOf(bill));
    // まだ決まっていない議案は数えない
    if (label === PENDING_LABEL || label.includes("継続")) continue;
    const last = lastMainVote(votesOf(bill));
    if (!last) continue;
    voted += 1;
    if (last.factions.some((f) => f.against > 0)) {
      split += 1;
      row.split += 1;
    }
  }
  // 同じ数なら先に出た順のまま（並べ替えは順を保つ）
  const results = [...rows.values()].sort((a, b) => b.count - a.count);

  return { total: bills.length, results, voted, split };
}

export function buildSessionResults(
  sessions: ScrapedSession[],
  voteFiles: VoteFile[]
): SessionResultsFile {
  const { ordered, rowKeyOf } = resolveBillRows(sessions);
  const { votes } = buildBillVotes(sessions, voteFiles);
  // 行の鍵 → その行の議案（あとの回に出た分で上書きして、最後の結果にする）
  const lastOfRow = new Map<string, ScrapedBill>();
  for (const session of ordered) {
    for (const bill of session.bills) {
      lastOfRow.set(rowKeyOf.get(bill) as string, bill);
    }
  }
  // 行の鍵は元の回の「slug:番号」
  const billsBySlug = new Map<string, ScrapedBill[]>();
  for (const [rowKey, bill] of lastOfRow) {
    const slug = rowKey.slice(0, rowKey.indexOf(":"));
    billsBySlug.set(slug, [...(billsBySlug.get(slug) ?? []), bill]);
  }
  const idOf = (bill: ScrapedBill) => uuidV5(`bill:${rowKeyOf.get(bill)}`);
  const votesOf = (bill: ScrapedBill) => votes[idOf(bill)] ?? [];
  const out: SessionResultsFile = {};
  for (const slug of [...billsBySlug.keys()].sort()) {
    out[slug] = buildSessionResult(billsBySlug.get(slug) ?? [], votesOf, idOf);
  }
  return out;
}

/** 1 つの会期を 1 行に書く（差分は会期ごとに見える） */
export function stringifySessionResults(file: SessionResultsFile): string {
  const lines = Object.keys(file).map(
    (slug) => `${JSON.stringify(slug)}:${JSON.stringify(file[slug])}`
  );
  return `{\n${lines.join(",\n")}\n}\n`;
}

export const sessionResultsPath = path.join(
  repoRoot,
  "data/yokohama/session-results.json"
);

/** data/yokohama の会期と賛否から session-results.json の中身を作る */
export async function buildSessionResultsFromRepo(): Promise<string> {
  return stringifySessionResults(
    buildSessionResults(
      await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
      await readVoteFiles(path.join(repoRoot, "data/yokohama/votes"))
    )
  );
}

/** 今の session-results.json（無ければ空） */
export async function readSessionResultsFile(): Promise<string> {
  try {
    return await readFile(sessionResultsPath, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw e;
  }
}

/** 作り直して書き、ひとことを返す */
export async function writeSessionResults(): Promise<string> {
  const text = await buildSessionResultsFromRepo();
  await writeFile(sessionResultsPath, text);
  const count = text.split("\n").filter((l) => l.startsWith('"')).length;
  return `定例会の結果のまとめ: ${count} 回`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(await writeSessionResults());
}
