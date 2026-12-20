/**
 * 注目の議案に出たものを除く（トップの「定例会の議案」の欄は、上の注目の欄と同じ議案を重ねて出さない）。
 * 欄を出すかどうかと、上の「最新の議案を見る」を出すかどうかの両方がこの結果で決まる。
 */
export function excludeFeaturedBills<T extends { id: string }>(
  bills: T[],
  featuredBillIds: ReadonlySet<string>
): T[] {
  return bills.filter((bill) => !featuredBillIds.has(bill.id));
}
