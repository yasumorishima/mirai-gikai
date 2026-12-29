/**
 * 注目の議案に出たものを除く（トップの「いちばん新しい議案」の欄は、注目の欄と同じ議案を重ねて出さない）。
 * 1 件も残らなければ、欄ごと出さない。
 */
export function excludeFeaturedBills<T extends { id: string }>(
  bills: T[],
  featuredBillIds: ReadonlySet<string>
): T[] {
  return bills.filter((bill) => !featuredBillIds.has(bill.id));
}
