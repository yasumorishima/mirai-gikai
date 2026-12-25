import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import { isUnanimous } from "@/features/bills/shared/utils/bill-vote-summary";
import type { SessionResult } from "../types/session-result";

/** 請願の結果の言葉 */
const PETITION_RESULTS = ["採択", "不採択"];

export type VoteShare = {
  /** 会派の賛否の記録がある議案の数（請願は入れない） */
  voted: number;
  /** そのうち全会一致でなかった議案の数 */
  split: number;
  /** 議案 100 件あたりの、全会一致でなかった議案の数 */
  splitPer100: number;
};

/** 議案ごとの採決（議決の日の順）から、いちばん新しい採決で数える */
export function countVoteShare(
  votesOfBills: readonly (readonly BillVote[])[]
): VoteShare {
  const last = votesOfBills.flatMap((votes) => {
    const main = votes.filter((v) => v.motion === "main");
    if (main.length === 0) return [];
    return [main.reduce((a, b) => (b.date > a.date ? b : a))];
  });
  const bills = last.filter((v) => !PETITION_RESULTS.includes(v.result));
  const split = bills.filter((v) => !isUnanimous(v)).length;
  return {
    voted: bills.length,
    split,
    splitPer100:
      bills.length > 0 ? Math.round((split / bills.length) * 100) : 0,
  };
}

/** 全部の定例会を足した、請願の結果ごとの件数 */
export function countPetitionResults(
  results: readonly SessionResult[]
): { label: string; count: number }[] {
  return PETITION_RESULTS.map((label) => ({
    label,
    count: results
      .flatMap((r) => r.results)
      .filter((row) => row.label === label)
      .reduce((acc, row) => acc + row.count, 0),
  }));
}
