/**
 * 会派ごとの賛否（data/yokohama/votes/<slug>.json）を、Neon の議案の行（id）ごとにまとめる。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-bill-votes
 *
 * 書き出し先：data/yokohama/bill-votes.json（サイトが議案の id で引く）。
 * 決算や継続審査の請願は、出された会期と議決された会期が違うので、
 * Neon に書くときと同じ道筋（resolveBillRows）で「どの行の議案か」を決める。
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  fiscalYear,
  fiscalYearOfNumber,
  readSessions,
  resolveBillRows,
  stripFiscalYear,
  uuidV5,
} from "./build-sync";
import type { VoteRow } from "./parse-votes";
import type { ScrapedSession, VoteFile } from "./types";

/** 1 回の採決（議案の番号は持たない。議案の id で引くので） */
export type BillVote = Omit<VoteRow, "billNumber"> & {
  /** 議決の日（YYYY-MM-DD） */
  date: string;
  /** 市の賛否一覧の PDF */
  sourceUrl: string;
};

/** 議案の id → 採決（議決の日の順・PDF の行の順） */
export type BillVotesFile = Record<string, BillVote[]>;

/**
 * 番号の書き方の違いをそろえる。
 * 会期のページと賛否一覧で「決算市第1号」と「決算市第1号議案」のように違うことがある。
 */
export function normalizeVoteNumber(number: string): string {
  const n = stripFiscalYear(number.normalize("NFKC").replace(/\s+/g, ""))
    // 会期のページの誤記「市第21議案」→「市第21号議案」
    .replace(/第(\d+)議案$/, "第$1号議案");
  return n.startsWith("決算") ? n.replace(/議案$/, "") : n;
}

/** 同じ鍵に違う値が来たら null にする（黙って上書きしない） */
function setOnce(map: Map<string, string | null>, k: string, v: string): void {
  if (!map.has(k)) map.set(k, v);
  else if (map.get(k) !== v) map.set(k, null);
}

export function buildBillVotes(
  sessions: ScrapedSession[],
  voteFiles: VoteFile[]
): {
  votes: BillVotesFile;
  /** どの議案にも当たらなかった採決（会期のページの誤記など） */
  unmatched: { slug: string; billNumber: string; date: string }[];
} {
  const { ordered, rowKeyOf } = resolveBillRows(sessions);
  // 会期と番号 → 行の鍵（その会期のページに載っている議案）
  // 同じ会期に同じ番号が 2 つあれば null（どちらか決められないので当てない）
  const inSession = new Map<string, string | null>();
  // 年度と番号 → 行の鍵（決算のように、出された会期と別の会期で議決されるもの）
  const inFiscalYear = new Map<string, string>();
  // 種類の字が無い番号 → 行の鍵（誤記の救い。同じ会期に 2 つあれば使わない）
  const withoutKind = new Map<string, string | null>();
  for (const session of ordered) {
    for (const bill of session.bills) {
      const key = rowKeyOf.get(bill) as string;
      const number = normalizeVoteNumber(bill.billNumber);
      setOnce(inSession, `${session.slug}:${number}`, key);
      // 会期のページで種類の字が抜けた番号（「市第86号議案」が「第86号議案」）
      if (number.startsWith("第")) {
        setOnce(withoutKind, `${session.slug}:${number}`, key);
      }
      const fy =
        fiscalYearOfNumber(bill.billNumber) ??
        (bill.submittedOn ? fiscalYear(bill.submittedOn) : null);
      // 同じ年度に同じ番号が 2 度出たら（継続）、最初の行のまま
      if (fy !== null && !inFiscalYear.has(`${fy}:${number}`)) {
        inFiscalYear.set(`${fy}:${number}`, key);
      }
    }
  }

  const votes: BillVotesFile = {};
  const unmatched: { slug: string; billNumber: string; date: string }[] = [];
  const files = [...voteFiles].sort(
    (a, b) =>
      (a.sources[0]?.date ?? "").localeCompare(b.sources[0]?.date ?? "") ||
      a.slug.localeCompare(b.slug)
  );
  for (const file of files) {
    for (const { billNumber, ...vote } of file.votes) {
      const number = normalizeVoteNumber(billNumber);
      const fy = fiscalYearOfNumber(billNumber) ?? fiscalYear(vote.date);
      const exact = inSession.get(`${file.slug}:${number}`);
      const loose = withoutKind.get(
        `${file.slug}:${number.replace(/^[^第]+/, "")}`
      );
      const key =
        exact === undefined
          ? loose === undefined
            ? inFiscalYear.get(`${fy}:${number}`)
            : loose
          : exact;
      if (!key) {
        unmatched.push({ slug: file.slug, billNumber, date: vote.date });
        continue;
      }
      const id = uuidV5(`bill:${key}`);
      votes[id] ??= [];
      votes[id].push(vote);
    }
  }
  for (const list of Object.values(votes)) {
    // 同じ日の中は PDF の行の順のまま（安定ソート）
    list.sort((a, b) => a.date.localeCompare(b.date));
  }
  return { votes, unmatched };
}

/** 1 つの議案を 1 行に書く（ファイルを小さくしつつ、差分は議案ごとに見える） */
export function stringifyBillVotes(votes: BillVotesFile): string {
  const lines = Object.keys(votes)
    .sort()
    .map((id) => `${JSON.stringify(id)}:${JSON.stringify(votes[id])}`);
  return `{\n${lines.join(",\n")}\n}\n`;
}

export async function readVoteFiles(dir: string): Promise<VoteFile[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  return Promise.all(
    files.map(
      async (f) =>
        JSON.parse(await readFile(path.join(dir, f), "utf8")) as VoteFile
    )
  );
}

export const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);
export const billVotesPath = path.join(
  repoRoot,
  "data/yokohama/bill-votes.json"
);

/** data/yokohama の会期と賛否から bill-votes.json の中身を作る */
export async function buildBillVotesFromRepo() {
  return buildBillVotes(
    await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
    await readVoteFiles(path.join(repoRoot, "data/yokohama/votes"))
  );
}

/** bill-votes.json を作り直して書く（会期や賛否を取り込んだあとに呼ぶ） */
export async function writeBillVotes(): Promise<string> {
  const { votes, unmatched } = await buildBillVotesFromRepo();
  await writeFile(billVotesPath, stringifyBillVotes(votes));
  return `賛否の対応: 議案 ${Object.keys(votes).length} 件に採決 ${Object.values(votes).flat().length} 行（どの議案にも当たらない採決 ${unmatched.length} 行）`;
}

async function main() {
  const { votes, unmatched } = await buildBillVotesFromRepo();
  await writeFile(billVotesPath, stringifyBillVotes(votes));
  console.log(
    `議案 ${Object.keys(votes).length} 件に採決 ${Object.values(votes).flat().length} 行 → ${billVotesPath}`
  );
  if (unmatched.length > 0) {
    console.log(
      `どの議案にも当たらなかった採決 ${unmatched.length} 行:\n${unmatched
        .map((u) => `${u.slug} ${u.date} ${u.billNumber}`)
        .join("\n")}`
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
