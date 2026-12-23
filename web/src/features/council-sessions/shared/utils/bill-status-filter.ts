import type {
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";

/** 会期の議案一覧の、結果での絞り込み */
export type StatusFilterType =
  | "all"
  | "approved"
  | "rejected"
  | "opposed"
  | "other";

/** 賛否が分かれた（反対・賛成が少ない側にいた）議案が 1 件でもあるか。無い回はボタンを出さない */
export function hasOpposedBills(bills: BillWithContent[]): boolean {
  return bills.some((b) => b.opposition_note);
}

export function filterBillsByStatus(
  bills: BillWithContent[],
  filter: StatusFilterType
): BillWithContent[] {
  switch (filter) {
    case "approved":
      return bills.filter((b) => b.status === "approved");
    case "rejected":
      return bills.filter((b) => b.status === "rejected");
    case "opposed":
      return bills.filter((b) => b.opposition_note);
    case "other":
      return bills.filter(
        (b) => b.status !== "approved" && b.status !== "rejected"
      );
    default:
      return bills;
  }
}

/** 結果の言葉（可決・認定・不採択など）が同じ議案だけにする */
export function filterByResult<T extends { id: string }>(
  bills: readonly T[],
  resultLabels: Readonly<Record<string, string>>,
  label: string
): T[] {
  return bills.filter((b) => resultLabels[b.id] === label);
}

export function filterComingSoonByStatus(
  bills: ComingSoonBill[],
  filter: StatusFilterType
): ComingSoonBill[] {
  switch (filter) {
    case "approved":
      return bills.filter((b) => b.status === "approved");
    case "rejected":
      return bills.filter((b) => b.status === "rejected");
    // 要約がまだの議案は、カードに賛否を出していないので絞り込みにも入れない
    case "opposed":
      return [];
    case "other":
      return bills.filter(
        (b) => b.status !== "approved" && b.status !== "rejected"
      );
    default:
      return bills;
  }
}
