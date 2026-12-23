import type {
  BillVote,
  FactionVote,
} from "@/features/bills/shared/types/bill-vote";
import {
  countVotes,
  shortFactionName,
} from "@/features/bills/shared/utils/bill-vote-summary";
import type { SessionResult } from "../types/session-result";
import { PENDING_LABEL } from "./session-results";

/** ある定例会での、会派ひとつの賛否のまとめ */
export type FactionSides = {
  name: string;
  /** 議員の数（欠席なども入れる。回の途中で変わったら、いちばん多いとき） */
  people: number;
  /** 市の一覧で別々の列なのに同じ名前（無所属など）で、ここでは 1 行にまとめたものか */
  separate: boolean;
  /** 採決に加わった（賛成か反対をした）議案の数 */
  voted: number;
  /** 決まった結果と違う側だった議案の id（一部の議員だけのときも入れる） */
  otherSide: string[];
  /** otherSide のうち、全員ではなく一部の議員だけだった議案の数 */
  partial: number;
};

type MergedVote = { yes: number; no: number; people: number; columns: number };

/** 同じ採決に同じ名前（無所属など）の列が 2 つあるときは、足して 1 つにする */
function mergeByName(
  factions: readonly FactionVote[]
): Map<string, MergedVote> {
  const merged = new Map<string, MergedVote>();
  for (const f of factions) {
    const name = shortFactionName(f.name);
    const sum = merged.get(name) ?? {
      yes: 0,
      no: 0,
      people: 0,
      columns: 0,
    };
    merged.set(name, {
      yes: sum.yes + f.for,
      no: sum.no + f.against,
      people: sum.people + f.for + f.against + f.absent + f.excluded,
      columns: sum.columns + 1,
    });
  }
  return merged;
}

/**
 * 会派ごとに、決まった結果と違う側だった議案を数える（会派は市の一覧に先に出た順）。
 *
 * 「反対」の数では数えない。請願などは委員会の「不採択」の報告に賛成か反対かを採決するので、
 * 反対が「採択を求めた」の意味になり、議案への反対と混ざってしまう。人数の多い側が
 * 決まった結果なので、少ない側に回ったかどうかなら、どの採決も同じ意味で数えられる
 * （議案カードの「反対した会派」「採択を求めた会派」と同じ側）。
 */
export function buildFactionSides(
  results: SessionResult["results"],
  votesOf: (billId: string) => readonly BillVote[]
): FactionSides[] {
  const sides = new Map<string, FactionSides>();
  for (const row of results) {
    // まだ決まっていない議案は数えない（session-results.json の voted と同じ）
    if (row.label === PENDING_LABEL || row.label.includes("継続")) continue;
    for (const id of row.bills) {
      const main = votesOf(id).filter((v) => v.motion === "main");
      if (main.length === 0) continue;
      // 継続した議案で採決が 2 回あれば新しい方
      const vote = main.reduce((a, b) => (b.date > a.date ? b : a));
      const { yes, no } = countVotes(vote);
      const other = no <= yes ? "no" : "yes";
      for (const [name, sum] of mergeByName(vote.factions)) {
        const side = sides.get(name) ?? {
          name,
          people: 0,
          separate: false,
          voted: 0,
          otherSide: [],
          partial: 0,
        };
        sides.set(name, side);
        side.people = Math.max(side.people, sum.people);
        side.separate ||= sum.columns > 1;
        if (sum.yes + sum.no === 0) continue;
        side.voted += 1;
        if (sum[other] === 0) continue;
        side.otherSide.push(id);
        if (sum.yes > 0 && sum.no > 0) side.partial += 1;
      }
    }
  }
  return [...sides.values()];
}

/**
 * 会派の名前と人数。人数が無いと、1 人だけの会派（大きな会派から分かれた人など）の
 * 賛否が、同じ党の全体の賛否に見えてしまう
 */
export function factionNameLabel(side: FactionSides): string {
  return `${side.name}（${side.separate ? "別々の" : ""}${side.people}人）`;
}

/** 「採決65件のうち、結果と違う側が18件」（全員でなかった分があれば添える） */
export function factionSidesLabel(side: FactionSides): string {
  const who = side.separate ? `${side.people}人のうち一部` : "一部の議員";
  const partial = side.partial > 0 ? `（${side.partial}件は${who}だけ）` : "";
  return `加わった採決${side.voted}件のうち、結果と違う側が${side.otherSide.length}件${partial}`;
}

/** いつも同じ側だった会派の並び。加わらなかった採決がある会派は、加わった数を添える */
export function sameSideNames(
  sides: readonly FactionSides[],
  totalVotes: number
): string {
  return sides
    .map((s) =>
      s.voted < totalVotes ? `${s.name}（加わったのは${s.voted}件）` : s.name
    )
    .join("、");
}
