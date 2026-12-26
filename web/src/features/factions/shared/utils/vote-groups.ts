import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import {
  countVotes,
  negativeReportOf,
  shortFactionName,
} from "@/features/bills/shared/utils/bill-vote-summary";
import { type SplitVote, splitVoteSides, type VoteSide } from "./split-votes";

export type VoteGroup<T> = {
  key: string;
  /** 少ない側だった会派の見出し（「反対した会派」など） */
  minorityLabel: string;
  /** 少ない側と多い側。会派の人数は、この欄でいちばん多かった形のもの */
  minority: VoteSide;
  majority: VoteSide;
  /** 全員が多い側だった会派のまとめ（「ほかの6会派は賛成」）。会派の中で分かれた会派は数えない */
  othersNote: string;
  sides: SplitVote;
  /** 賛成と反対の人数。議案によって違えば「70〜74」のように幅で書く */
  yesPeople: string;
  noPeople: string;
  /** 会派の人数が、議案によって違うか（欠席や、会派を移った人がいたとき） */
  minorityVaries: boolean;
  majorityVaries: boolean;
  items: T[];
};

/**
 * 賛成した会派と反対した会派が同じ採決を、1 つにまとめる（先に出た順）。
 * 欠席で人数が少し違うだけなら同じとみなす。会派の中で分かれた採決は、分かれた人数まで同じものだけまとめる
 */
export function groupVotes<T extends { vote: BillVote }>(
  items: readonly T[]
): VoteGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = patternOf(item.vote);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([key, own]) => {
    const all = own.map(({ vote }) => splitVoteSides(vote));
    const sides = mostCommon(all);
    const noIsFewer = sides.no.people <= sides.yes.people;
    const [minority, majority] = noIsFewer
      ? [sides.no, sides.yes]
      : [sides.yes, sides.no];
    const minorityNames = new Set(minority.factions.map(nameOf));
    const others = majority.factions.filter(
      (f) => !minorityNames.has(nameOf(f))
    );
    return {
      key,
      minorityLabel: noIsFewer
        ? opposedLabel(negativeReportOf(own[0].vote))
        : "賛成した会派",
      minority,
      majority,
      othersNote: `ほかの${others.length}会派は${noIsFewer ? sides.yes.label.replace("委員会の", "") : "反対"}`,
      sides,
      yesPeople: rangeOf(all.map((side) => side.yes.people)),
      noPeople: rangeOf(all.map((side) => side.no.people)),
      minorityVaries: varies(all.map((v) => (noIsFewer ? v.no : v.yes))),
      majorityVaries: varies(all.map((v) => (noIsFewer ? v.yes : v.no))),
      items: own,
    };
  });
}

/** いちばん多かった形（同じ数なら先に出たもの） */
function mostCommon(all: readonly SplitVote[]): SplitVote {
  const counts = new Map<string, number>();
  for (const sides of all) {
    const key = JSON.stringify(sides);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const most = Math.max(...counts.values());
  return (
    all.find((sides) => counts.get(JSON.stringify(sides)) === most) ?? all[0]
  );
}

/** 「乙（5人のうち2人）」の「乙」 */
const nameOf = (faction: string) => faction.replace(/（[^（）]*）$/, "");

/** 「77」か「70〜74」 */
function rangeOf(people: readonly number[]): string {
  const [min, max] = [Math.min(...people), Math.max(...people)];
  return min === max ? `${min}` : `${min}〜${max}`;
}

const varies = (sides: readonly VoteSide[]) =>
  new Set(sides.map((side) => side.factions.join())).size > 1;

/** 委員会の「不採択」「否決」の報告に反対した側は、採択や可決を求めた側 */
function opposedLabel(report: string | null): string {
  if (!report) return "反対した会派";
  return report.includes("不採択") ? "採択を求めた会派" : "可決を求めた会派";
}

/** どの会派がどちら側だったかを表す文字（同じ文字なら、同じ分かれ方） */
function patternOf(vote: BillVote): string {
  const { yes, no } = countVotes(vote);
  const stances = vote.factions.map((f) => {
    const name = shortFactionName(f.name);
    if (f.for > 0 && f.against > 0) return `${name}:${f.for}/${f.against}`;
    return `${name}:${f.for > 0 ? "賛成" : f.against > 0 ? "反対" : "なし"}`;
  });
  return [negativeReportOf(vote) ?? "", no <= yes, ...stances].join("|");
}
