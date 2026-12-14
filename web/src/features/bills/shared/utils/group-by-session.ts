/**
 * 並んだ議案を、続けて同じ定例会のものごとにまとめる（並びは変えない）。
 * 見出しの定例会の名前を、議案ごとではなく 1 回だけ出すために使う。
 */
export function groupConsecutiveBySession<
  T extends { council_session_id: string | null },
>(bills: readonly T[]): { sessionId: string | null; bills: T[] }[] {
  const groups: { sessionId: string | null; bills: T[] }[] = [];
  for (const bill of bills) {
    const last = groups.at(-1);
    if (last && last.sessionId === bill.council_session_id) {
      last.bills.push(bill);
    } else {
      groups.push({ sessionId: bill.council_session_id, bills: [bill] });
    }
  }
  return groups;
}
