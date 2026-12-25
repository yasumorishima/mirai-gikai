/** しおりをはさんだ議案（お使いのブラウザの中にだけ残す） */
export type SavedBill = {
  id: string;
  title: string;
  /** 議案が出た定例会の名前（分からなければ空） */
  session: string;
};

export const SAVED_BILLS_KEY = "saved-bills";

/** 残しておく数の上限（古いものから外す） */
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
