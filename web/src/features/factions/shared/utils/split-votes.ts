import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import {
  negativeReportOf,
  shortFactionName,
} from "@/features/bills/shared/utils/bill-vote-summary";

export type VoteSide = {
  /** 賛成・反対。委員会の報告への賛否なら、何に賛成したかまで書く */
  label: string;
  people: number;
  /** 会派の名前と人数（市の一覧の順） */
  factions: string[];
};

export type SplitVote = { yes: VoteSide; no: VoteSide };

/** 議案そのものの、いちばん新しい採決 */
export function lastMainVote(votes: readonly BillVote[]): BillVote | null {
  const main = votes.filter((v) => v.motion === "main");
  return main.length > 0
    ? main.reduce((a, b) => (b.date > a.date ? b : a))
    : null;
}

type Merged = { yes: number; no: number; columns: number };

/**
 * 賛成した会派と反対した会派。
 * 会派の中で分かれたら両方に出し、何人のうち何人かを書く。同じ名前（無所属など）の列は 1 つにまとめる。
 * 会派から一人だけのことも多いので、人数はいつも添える（党の全体の賛否に見えないように）
 */
export function splitVoteSides(vote: BillVote): SplitVote {
  const merged = new Map<string, Merged>();
  for (const f of vote.factions) {
    const name = shortFactionName(f.name);
    const sum = merged.get(name) ?? { yes: 0, no: 0, columns: 0 };
    merged.set(name, {
      yes: sum.yes + f.for,
      no: sum.no + f.against,
      columns: sum.columns + 1,
    });
  }
  const sideOf = (side: "yes" | "no") =>
    [...merged].flatMap(([name, m]) => {
      if (m[side] === 0) return [];
      const both = m.yes > 0 && m.no > 0;
      const separate = m.columns > 1 ? "別々の" : "";
      return both
        ? `${name}（${separate}${m.yes + m.no}人のうち${m[side]}人）`
        : `${name}（${separate}${m[side]}人）`;
    });
  const total = (side: "yes" | "no") =>
    [...merged.values()].reduce((sum, m) => sum + m[side], 0);

  const report = negativeReportOf(vote);
  const wanted = report?.includes("不採択") ? "採択" : "可決";
  return {
    yes: {
      label: report ? `委員会の「${report}」に賛成` : "賛成",
      people: total("yes"),
      factions: sideOf("yes"),
    },
    no: {
      label: report
        ? `委員会の「${report}」に反対（${wanted}を求めた）`
        : "反対",
      people: total("no"),
      factions: sideOf("no"),
    },
  };
}
