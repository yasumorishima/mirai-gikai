import "server-only";
// 議案の場所のある区（要約に書いた wards: を議案の id ごとにまとめたもの）と、横浜市の区の一覧。
// リポジトリの JSON をそのまま読む（要約の PR を merge するとサイトも作り直される）
import billWards from "../../../../../../data/yokohama/bill-wards.json";
import wards from "../../../../../../data/yokohama/wards.json";
import {
  type BillWards,
  countBillsByWard,
  type WardChip,
} from "../../shared/utils/bill-wards";

/** 横浜市の区（市の並びの順） */
export function getWards(): readonly string[] {
  return wards;
}

/** すべての議案の区（議案の id ごと） */
export function getAllBillWards(): BillWards {
  return billWards as BillWards;
}

export function getBillWards(billId: string): readonly string[] {
  return getAllBillWards()[billId] ?? [];
}

/** 区で探すボタン（件数つき・0 件の区も入れる） */
export function getWardChips(): WardChip[] {
  return countBillsByWard(getAllBillWards(), getWards());
}
