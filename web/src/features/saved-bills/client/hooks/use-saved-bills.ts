"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  parseSavedBills,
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

function read(): string | null {
  try {
    return localStorage.getItem(SAVED_BILLS_KEY);
  } catch {
    return null;
  }
}

/** しおりの一覧と、はさむ・外す操作。サーバーと、読み込みの直後は undefined */
export function useSavedBills() {
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribe,
    read,
    () => undefined
  );
  const bills = useMemo(
    () => (raw === undefined ? undefined : parseSavedBills(raw)),
    [raw]
  );
  /** 保存できなければ false（ブラウザが保存を止めているときなど） */
  const toggle = (bill: SavedBill): boolean => {
    try {
      localStorage.setItem(
        SAVED_BILLS_KEY,
        JSON.stringify(toggleSavedBill(parseSavedBills(read()), bill))
      );
    } catch {
      return false;
    }
    window.dispatchEvent(new Event(CHANGED));
    return true;
  };
  return { bills, toggle };
}
