import type { ManagerBill } from "./facilities-view";

/** 議案でまかせる期間。施設ごとに違う・始まる日が決まっていないときは null */
export function managerPeriodOf(
  bill: ManagerBill | undefined
): { from: string; until: string } | null {
  const [first, ...rest] = bill?.rows ?? [];
  if (!first?.from) return null;
  const { from, until } = first;
  return rest.every((row) => row.from === from && row.until === until)
    ? { from, until }
    : null;
}

export type OtherTerm = {
  billId: string;
  facility: string;
  manager: string;
  from: string | null;
  until: string;
};

/** これより多くの施設をまとめて決めた議案では、施設ごとの前後を並べない（一覧のほうが探しやすい） */
const MAX_FACILITIES = 3;

/** 同じ施設をまかせる相手を決めた、ほかの議案（新しいものから） */
export function otherTermsOf(
  bills: readonly ManagerBill[],
  billId: string
): OtherTerm[] {
  const names = bills.find((b) => b.billId === billId)?.rows ?? [];
  if (names.length > MAX_FACILITIES) return [];
  const facilities = new Set(names.map((row) => row.facility));
  return bills
    .filter((b) => b.billId !== billId)
    .flatMap((b) =>
      b.rows
        .filter((row) => facilities.has(row.facility))
        .map((row) => ({ billId: b.billId, ...row }))
    )
    .sort((a, b) => b.until.localeCompare(a.until));
}
