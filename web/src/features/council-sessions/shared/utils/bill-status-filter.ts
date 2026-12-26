import type {
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";
import { resultGroupOf } from "@/features/bills/shared/utils/bill-filters";

/** 会期の議案一覧の、結果での絞り込み */
export type StatusFilterType =
  | "all"
  | "pending"
  | "approved"
  | "rejected"
  | "opposed"
  | "other";

export function filterBillsByStatus(
  bills: BillWithContent[],
  filter: StatusFilterType
): BillWithContent[] {
  if (filter === "all") return bills;
  // 賛否が分かれた（反対・賛成が少ない側にいた）議案
  if (filter === "opposed") return bills.filter((b) => b.opposition_note);
  return bills.filter((b) => resultGroupOf(b) === filter);
}

/** 図の行を押したときの議案だけにする */
export function filterByIds<T extends { id: string }>(
  bills: readonly T[],
  ids: readonly string[]
): T[] {
  const wanted = new Set(ids);
  return bills.filter((b) => wanted.has(b.id));
}

export function filterComingSoonByStatus(
  bills: ComingSoonBill[],
  filter: StatusFilterType
): ComingSoonBill[] {
  if (filter === "all") return bills;
  // 要約がまだの議案は、カードに賛否を出していないので絞り込みにも入れない
  if (filter === "opposed") return [];
  return bills.filter((b) => resultGroupOf(b) === filter);
}

const FILTER_LABELS: { key: StatusFilterType; label: string }[] = [
  { key: "pending", label: "結果待ち" },
  { key: "approved", label: "可決・採択など" },
  { key: "rejected", label: "否決・不採択など" },
  { key: "opposed", label: "賛否が分かれた議案" },
  { key: "other", label: "了承・撤回など" },
];

/**
 * 出すボタン。押しても 1 件も出ないもの（会期の初めの「可決」など）は出さない。
 * 「すべて」と同じ中身のボタンしか無いときは、しぼる意味が無いので空にする。
 */
export function availableStatusFilters(
  bills: BillWithContent[],
  comingSoonBills: ComingSoonBill[]
): { key: StatusFilterType; label: string }[] {
  const filters = FILTER_LABELS.map((f) => ({
    ...f,
    count:
      filterBillsByStatus(bills, f.key).length +
      filterComingSoonByStatus(comingSoonBills, f.key).length,
  })).filter((f) => f.count > 0);
  const total = bills.length + comingSoonBills.length;
  if (filters.every((f) => f.count === total)) return [];
  return [
    { key: "all", label: "すべて" },
    ...filters.map(({ key, label }) => ({ key, label })),
  ];
}
