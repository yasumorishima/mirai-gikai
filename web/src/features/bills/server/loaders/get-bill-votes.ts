import "server-only";
// 市の賛否一覧の PDF から取り込んだ会派ごとの賛否（議案の id ごと）。
// リポジトリの JSON をそのまま読む（取り込みの PR を merge するとサイトも作り直される）
import billVotes from "../../../../../../data/yokohama/bill-votes.json";
import type { BillWithContent } from "../../shared/types";
import type { BillVote } from "../../shared/types/bill-vote";
import {
  oppositionNote,
  orderVotes,
} from "../../shared/utils/bill-vote-summary";

export function getBillVotes(billId: string): BillVote[] {
  const votes = (billVotes as Record<string, BillVote[]>)[billId];
  return votes ? orderVotes(votes) : [];
}

/** 一覧のカード用に、反対した会派の一行（opposition_note）を付ける */
export function withOppositionNotes<T extends BillWithContent>(
  bills: T[]
): T[] {
  return bills.map((bill) => ({
    ...bill,
    opposition_note: oppositionNote(getBillVotes(bill.id)),
  }));
}
