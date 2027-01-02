import { compareJaNumeric } from "@/lib/utils/compare-ja";

interface OrderableBill {
  id: string;
  status_order?: number | null;
  published_at: string | null;
  bill_number: string | null;
}

/**
 * 同じ状態・同じ日に出た議案を、番号の順に並べる（番号が無い・同じものは id の順）。
 * データベースは同じ日の中の順番を決めていないので、そのままだと読むたびに並びが変わり、
 * 議案ページの「一覧の◯番目」や前後の議案も変わってしまう。日どうしの順番は変えない
 */
export function orderSameDayBills<T extends OrderableBill>(
  bills: readonly T[]
): T[] {
  const dayOf = (bill: T) => `${bill.status_order}|${bill.published_at}`;
  const groups = new Map<string, number>();
  for (const bill of bills) {
    if (!groups.has(dayOf(bill))) groups.set(dayOf(bill), groups.size);
  }
  return [...bills].sort(
    (a, b) =>
      (groups.get(dayOf(a)) ?? 0) - (groups.get(dayOf(b)) ?? 0) ||
      Number(!a.bill_number) - Number(!b.bill_number) ||
      compareJaNumeric(a.bill_number ?? "", b.bill_number ?? "") ||
      (a.id < b.id ? -1 : 1)
  );
}
