/** しおりをはさんだ議案（お使いのブラウザの中にだけ残す） */
export type SavedBill = {
  id: string;
  title: string;
  /** 議案が出た定例会の名前（分からなければ空） */
  session: string;
};

export const SAVED_BILLS_KEY = "saved-bills";

/** 最近見た議案（同じくブラウザの中だけ） */
export const RECENT_BILLS_KEY = "recent-bills";

/** 残しておく数の上限（古いものから外す） */
export const MAX_RECENT_BILLS = 10;
export const MAX_SAVED_BILLS = 100;

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const isSavedBill = (value: unknown): value is SavedBill => {
  if (typeof value !== "object" || value === null) return false;
  const { id, title, session } = value as Record<string, unknown>;
  return (
    typeof id === "string" &&
    UUID.test(id) &&
    typeof title === "string" &&
    title !== "" &&
    typeof session === "string"
  );
};

/** 保存された文字を読む（新しくはさんだものが先）。こわれた値は捨てる */
export function parseSavedBills(raw: string | null): SavedBill[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isSavedBill) : [];
  } catch {
    return [];
  }
}

/** はさんでいなければ先頭に足し、はさんでいれば外す */
export function toggleSavedBill(
  bills: readonly SavedBill[],
  { id, title, session }: SavedBill
): SavedBill[] {
  const rest = bills.filter((b) => b.id !== id);
  return rest.length < bills.length
    ? rest
    : [{ id, title, session }, ...rest].slice(0, MAX_SAVED_BILLS);
}

/** 見た議案を先頭に足す（前に見たものなら、先頭へ移す） */
export function addRecentBill(
  bills: readonly SavedBill[],
  { id, title, session }: SavedBill
): SavedBill[] {
  return [{ id, title, session }, ...bills.filter((b) => b.id !== id)].slice(
    0,
    MAX_RECENT_BILLS
  );
}
