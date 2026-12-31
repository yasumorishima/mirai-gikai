import "server-only";
// 市の賛否一覧の PDF から取り込んだ会派ごとの賛否（議案の id ごと）。
// リポジトリの JSON をそのまま読む（取り込みの PR を merge するとサイトも作り直される）
import billVotes from "../../../../../../data/yokohama/bill-votes.json";
import type { BillWithContent } from "../../shared/types";
import type { BillVote } from "../../shared/types/bill-vote";
import {
  decidedWithoutCommittee,
  oppositionNote,
  orderVotes,
} from "../../shared/utils/bill-vote-summary";

export function getBillVotes(billId: string): BillVote[] {
  const votes = (billVotes as Record<string, BillVote[]>)[billId];
  return votes ? orderVotes(votes) : [];
}

/** 賛否の記録がある議案の全部の採決 */
export const getAllBillVotes = (): BillVote[][] =>
  Object.values(billVotes as Record<string, BillVote[]>);

let splitVotes: ReadonlySet<string> | null = null;

/** 本会議の採決で、賛成と反対の両方があった議案か（賛否の記録が無ければ false） */
export function isSplitVote(billId: string): boolean {
  // 探すページは全部の議案について聞く。記録は動いている間に変わらないので、1 回だけ調べる
  splitVotes ??= new Set(
    Object.keys(billVotes).filter(
      (id) => oppositionNote(getBillVotes(id)) !== null
    )
  );
  return splitVotes.has(billId);
}

/** その会派の名前が、カードの賛否の一行で「ほか◯」に隠れる議案なら、先頭に出した一行 */
export function hiddenFactionNote(
  billId: string,
  faction: string
): string | null {
  const votes = getBillVotes(billId);
  const plain = oppositionNote(votes);
  const first = oppositionNote(votes, faction);
  // 先頭 3 つに入っていれば、並べ替えても「ほか」の外の顔ぶれは同じ
  const shown = (note: string | null) =>
    [...(note?.replace(/^[^：]*：/, "").split("、") ?? [])].sort().join("、");
  return shown(plain) === shown(first) ? null : first;
}

/** 一覧のカード用に、賛否の記録から分かること（反対した会派の一行・委員会にかけたか）を付ける */
export function withVoteFacts<T extends BillWithContent>(bills: T[]): T[] {
  return bills.map((bill) => {
    const votes = getBillVotes(bill.id);
    return {
      ...bill,
      opposition_note: oppositionNote(votes),
      no_committee: decidedWithoutCommittee(votes),
    };
  });
}
