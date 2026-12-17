import "server-only";
// 議案の始まる日（要約に書いた starts: を議案の id ごとにまとめたもの）。
// リポジトリの JSON をそのまま読む（要約の PR を merge するとサイトも作り直される）
import billStarts from "../../../../../../data/yokohama/bill-starts.json";
import type { BillStart } from "../../shared/types/bill-start";

export function getBillStarts(billId: string): BillStart[] {
  return getAllBillStarts()[billId] ?? [];
}

/** すべての議案の始まる日（議案の id ごと） */
export function getAllBillStarts(): Record<string, BillStart[]> {
  return billStarts as Record<string, BillStart[]>;
}
