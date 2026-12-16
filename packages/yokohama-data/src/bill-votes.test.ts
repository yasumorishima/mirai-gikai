import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  billVotesPath,
  buildBillVotes,
  buildBillVotesFromRepo,
  normalizeVoteNumber,
  stringifyBillVotes,
} from "./bill-votes";
import { buildSyncPayload, uuidV5 } from "./build-sync";
import type { ScrapedBill, ScrapedSession, VoteFile } from "./types";

const bill = (over: Partial<ScrapedBill>): ScrapedBill => ({
  key: "",
  billNumber: "",
  name: "架空の議案",
  kind: "bill",
  submitter: "市長提出議案",
  submittedOn: null,
  billType: null,
  category: "",
  pdfUrl: null,
  result: null,
  resultDocUrl: null,
  amendments: [],
  ...over,
});

const session = (slug: string, bills: ScrapedBill[]): ScrapedSession => ({
  slug,
  name: slug,
  year: 2025,
  sourceUrl: `https://www.city.yokohama.lg.jp/${slug}.html`,
  bills: bills.map((b) => ({ ...b, key: `${slug}:${b.billNumber}` })),
});

const vote = (
  billNumber: string,
  date: string,
  result = "原案可決"
): VoteFile["votes"][number] => ({
  billNumber,
  motion: "main",
  proposers: null,
  result,
  committeeReport: null,
  factions: [],
  date,
  sourceUrl: `https://www.city.yokohama.lg.jp/${date}.pdf`,
});

const voteFile = (slug: string, votes: VoteFile["votes"]): VoteFile => ({
  slug,
  sources: [...new Set(votes.map((v) => v.date))].map((date) => ({
    date,
    url: `https://www.city.yokohama.lg.jp/${date}.pdf`,
  })),
  votes,
});

const idOf = (key: string) => uuidV5(`bill:${key}`);

describe("normalizeVoteNumber", () => {
  it.each([
    ["市第47号議案", "市第47号議案"],
    ["決算市第1号議案", "決算市第1号"],
    ["決算市第1号", "決算市第1号"],
    ["令和6年度請願第24号", "請願第24号"],
    ["市第 128 号議案", "市第128号議案"],
    ["市第21議案", "市第21号議案"],
  ])("%s → %s", (raw, want) => {
    expect(normalizeVoteNumber(raw)).toBe(want);
  });
});

describe("buildBillVotes（会期のページの誤記と重なり）", () => {
  it("種類の字が抜けた番号（第86号議案）にも当てる", () => {
    const s = session("r04-4", [
      bill({ billNumber: "第86号議案", submittedOn: "2022-11-30" }),
    ]);
    const { votes, unmatched } = buildBillVotes(
      [s],
      [voteFile("r04-4", [vote("市第86号議案", "2022-12-23")])]
    );
    expect(unmatched).toEqual([]);
    expect(votes[idOf("r04-4:第86号議案")]).toHaveLength(1);
  });

  it("同じ会期に同じ番号が 2 つあれば、どちらにも当てない", () => {
    const s = session("r07-2", [
      bill({ billNumber: "令和6年度請願第24号", submittedOn: "2025-02-01" }),
      bill({ billNumber: "請願第24号", submittedOn: "2025-05-01" }),
    ]);
    const { votes, unmatched } = buildBillVotes(
      [s],
      [voteFile("r07-2", [vote("請願第24号", "2025-05-30", "不採択")])]
    );
    expect(votes).toEqual({});
    expect(unmatched).toHaveLength(1);
  });
});

describe("buildBillVotes", () => {
  // 令和7年度：第3回で決算と請願第24号が出て、決算は第4回で議決。
  // 第2回では前の年度（令和6年度）から継続した請願第24号を議決した
  const r06_4 = session("r06-4", [
    bill({
      billNumber: "請願第24号",
      kind: "petition",
      submitter: "請願",
      submittedOn: "2024-12-10",
      result: "継続審査",
    }),
  ]);
  const r07_2 = session("r07-2", [
    bill({
      billNumber: "令和6年度請願第24号",
      kind: "petition",
      submitter: "前の会期からの継続",
      result: "不採択",
    }),
    bill({ billNumber: "市第1号議案", submittedOn: "2025-05-28" }),
  ]);
  const r07_3 = session("r07-3", [
    bill({ billNumber: "決算市第1号議案", submittedOn: "2025-09-08" }),
    bill({
      billNumber: "請願第24号",
      kind: "petition",
      submitter: "請願",
      submittedOn: "2025-09-12",
      result: "採択",
    }),
  ]);
  const sessions = [r06_4, r07_2, r07_3];

  it("継続した請願は、最初に出た会期の行に付ける（同じ番号の新しい請願と取り違えない）", () => {
    const { votes, unmatched } = buildBillVotes(sessions, [
      voteFile("r07-2", [vote("請願第24号", "2025-06-05", "不採択")]),
      voteFile("r07-3", [vote("請願第24号", "2025-09-25", "採択")]),
    ]);
    expect(unmatched).toEqual([]);
    expect(votes[idOf("r06-4:請願第24号")].map((v) => v.result)).toEqual([
      "不採択",
    ]);
    expect(votes[idOf("r07-3:請願第24号")].map((v) => v.result)).toEqual([
      "採択",
    ]);
  });

  it("別の会期で議決した決算は、同じ年度の番号で探す（「議案」の有無の違いもそろえる）", () => {
    const { votes } = buildBillVotes(sessions, [
      voteFile("r07-4", [vote("決算市第1号", "2025-12-04", "認定")]),
    ]);
    expect(votes[idOf("r07-3:決算市第1号議案")].map((v) => v.result)).toEqual([
      "認定",
    ]);
  });

  it("どの議案にも当たらない採決は unmatched に出す（年度が違えば同じ番号でも当てない）", () => {
    const { votes, unmatched } = buildBillVotes(sessions, [
      voteFile("r08-2", [vote("市第1号議案", "2026-06-05")]),
    ]);
    expect(votes).toEqual({});
    expect(unmatched).toEqual([
      { slug: "r08-2", billNumber: "市第1号議案", date: "2026-06-05" },
    ]);
  });

  it("修正の動議と議案そのものを、議決の日と PDF の行の順で並べる", () => {
    const amendment = {
      ...vote("市第1号議案", "2025-06-05", "否決"),
      motion: "amendment" as const,
    };
    const { votes } = buildBillVotes(sessions, [
      voteFile("r07-2", [amendment, vote("市第1号議案", "2025-06-05")]),
    ]);
    expect(votes[idOf("r07-2:市第1号議案")].map((v) => v.motion)).toEqual([
      "amendment",
      "main",
    ]);
  });
});

describe("data/yokohama/bill-votes.json", () => {
  it("会期と賛否のファイルから作り直したものと同じ（作り直し忘れを防ぐ）", async () => {
    const { votes } = await buildBillVotesFromRepo();
    expect(await readFile(billVotesPath, "utf8")).toBe(
      stringifyBillVotes(votes)
    );
  });

  it("すべての議案の id が、Neon に書く議案の行にある", async () => {
    const { votes } = await buildBillVotesFromRepo();
    const { readSessions } = await import("./build-sync");
    const { repoRoot } = await import("./bill-votes");
    const payload = buildSyncPayload(
      await readSessions(`${repoRoot}/data/yokohama/sessions`)
    );
    const ids = new Set(payload.bills.map((b) => b.id));
    expect(Object.keys(votes).filter((id) => !ids.has(id))).toEqual([]);
  });
});
