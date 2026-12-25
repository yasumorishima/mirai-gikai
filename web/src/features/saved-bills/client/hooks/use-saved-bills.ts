"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  addRecentBill,
  parseSavedBills,
  RECENT_BILLS_KEY,
  SAVED_BILLS_KEY,
  type SavedBill,
  toggleSavedBill,
} from "../../shared/utils/saved-bills";

const CHANGED = "saved-bills-changed";

function subscribe(onChange: () => void) {
  // storage はほかのタブでの変更、CHANGED は同じページの中での変更
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** 保存できなければ false（ブラウザが保存を止めているときなど） */
function update(
  key: string,
  change: (bills: SavedBill[]) => SavedBill[]
): boolean {
  try {
    const next = change(parseSavedBills(read(key)));
    if (next.length > 0) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

/** ブラウザに残した議案の一覧。サーバーと、読み込みの直後は undefined */
function useStoredBills(key: string): SavedBill[] | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribe,
    useCallback(() => read(key), [key]),
    () => undefined
  );
  return useMemo(
    () => (raw === undefined ? undefined : parseSavedBills(raw)),
    [raw]
  );
}

/** しおりの一覧と、はさむ・外す操作 */
export function useSavedBills() {
  return {
    bills: useStoredBills(SAVED_BILLS_KEY),
    toggle: (bill: SavedBill): boolean =>
      update(SAVED_BILLS_KEY, (bills) => toggleSavedBill(bills, bill)),
  };
}

export const recordRecentBill = (bill: SavedBill): boolean =>
  update(RECENT_BILLS_KEY, (bills) => addRecentBill(bills, bill));

/** 最近見た議案の一覧と、全部消す操作 */
export function useRecentBills() {
  return {
    bills: useStoredBills(RECENT_BILLS_KEY),
    clear: (): boolean => update(RECENT_BILLS_KEY, () => []),
  };
}
