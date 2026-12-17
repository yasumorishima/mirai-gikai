/**
 * 定例会ごとの結果のまとめ（結果ごとの議案の数・会派の賛否が分かれた議案の数）。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-session-results
 *
 * 書き出し先：data/yokohama/session-results.json（サイトの定例会の議案一覧が、閉会した回に出す）。
 * 結果の言葉は会期のページの原文（可決・認定・同意・了承・不採択など）。Neon の status は
 * 可決・認定・同意をまとめて approved にしているので、ここでは会期のファイルから数える。
 * 賛否は、その会期のページの議案に、議案ページと同じ道筋（buildBillVotes）で当てた採決で数える
 * （賛否一覧の PDF には前の回の決算の採決なども入るので、会期のファイルの数とは合わせない）。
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

export type SessionResult = {
  /** 会期のページの議案の数 */
  total: number;
  /** 結果の言葉と件数（多い順・同じ数なら会期のページに先に出た順） */
  results: { label: string; count: number }[];
  /** 会期のページの議案のうち、本会議の採決の賛否が分かる議案の数（継続審査・結果待ちは数えない） */
  voted: number;
  /** そのうち反対した人（少ない側）がいた議案の数 */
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

export function buildSessionResult(
  session: ScrapedSession,
  votesOf: (bill: ScrapedBill) => readonly BillVote[]
): SessionResult {
  const counts = new Map<string, number>();
  for (const bill of session.bills) {
    const label = normalizeResultLabel(bill.result);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const order = [...counts.keys()];
  const results = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort(
      (a, b) =>
        b.count - a.count || order.indexOf(a.label) - order.indexOf(b.label)
    );

  let voted = 0;
  let split = 0;
  for (const bill of session.bills) {
    const label = normalizeResultLabel(bill.result);
    // この回で決まっていない議案（次の回で採決したもの）は、この回の数に入れない
    if (label === PENDING_LABEL || label.includes("継続")) continue;
    // 議案そのものの採決（main）の、いちばん新しいもの（採決の日の順に並んでいる）
    const main = votesOf(bill).filter((v) => v.motion === "main");
    const last = main[main.length - 1];
    if (!last) continue;
    voted += 1;
    if (last.factions.some((f) => f.against > 0)) split += 1;
  }

  return { total: session.bills.length, results, voted, split };
}

export function buildSessionResults(
  sessions: ScrapedSession[],
  voteFiles: VoteFile[]
): SessionResultsFile {
  const { rowKeyOf } = resolveBillRows(sessions);
  const { votes } = buildBillVotes(sessions, voteFiles);
  const votesOf = (bill: ScrapedBill) => {
    const key = rowKeyOf.get(bill);
    return key ? (votes[uuidV5(`bill:${key}`)] ?? []) : [];
  };
  const out: SessionResultsFile = {};
  for (const session of [...sessions].sort((a, b) =>
    a.slug.localeCompare(b.slug)
  )) {
    if (session.bills.length === 0) continue;
    out[session.slug] = buildSessionResult(session, votesOf);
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
