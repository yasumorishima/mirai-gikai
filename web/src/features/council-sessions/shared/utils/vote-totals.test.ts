import { describe, expect, it } from "vitest";
import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import type { SessionResult } from "../types/session-result";
import { countPetitionResults, countVoteShare } from "./vote-totals";

const vote = (
  against: number,
  result = "原案可決",
  extra: Partial<BillVote> = {}
): BillVote => ({
  motion: "main",
  proposers: null,
  result,
  committeeReport: null,
  factions: [
    { abbr: "甲", name: "甲", for: 40, against, absent: 0, excluded: 0 },
  ],
  date: "2026-12-10",
  sourceUrl: "https://example.com/v.pdf",
  ...extra,
});

describe("countVoteShare", () => {
  it("請願を除き、反対のあった議案を数える", () => {
    expect(
      countVoteShare([
        [vote(0)],
        [vote(3)],
        [vote(0, "認定")],
        [vote(5, "不採択")],
        [vote(0, "採択")],
      ])
    ).toEqual({ voted: 3, split: 1, splitPer100: 33 });
  });

  it("2 回採決した議案は新しい方。修正案の採決は数えない", () => {
    expect(
      countVoteShare([
        [vote(3, "原案可決", { date: "2026-09-01" }), vote(0)],
        [vote(0), vote(9, "否決", { motion: "amendment" })],
      ])
    ).toEqual({ voted: 2, split: 0, splitPer100: 0 });
  });

  it("記録が無ければ 0", () => {
    expect(countVoteShare([]).splitPer100).toBe(0);
  });
});

describe("countPetitionResults", () => {
  const session = (rows: [label: string, count: number][]): SessionResult => ({
    total: 0,
    voted: 0,
    split: 0,
    results: rows.map(([label, count]) => ({
      label,
      count,
      split: 0,
      bills: [],
    })),
  });

  it("回ごとの件数を足す", () => {
    expect(
      countPetitionResults([
        session([
          ["可決", 8],
          ["採択", 1],
          ["不採択", 1],
        ]),
        session([["不採択", 3]]),
      ])
    ).toEqual([
      { label: "採択", count: 1 },
      { label: "不採択", count: 4 },
    ]);
  });
});
