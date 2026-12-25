"use client";

import { useSyncExternalStore } from "react";
import { MY_WARD_KEY } from "../../shared/utils/my-ward";

const CHANGED = "my-ward-changed";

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
    return localStorage.getItem(MY_WARD_KEY);
  } catch {
    return null;
  }
}

/** 残した自分の区。サーバーと、読み込みの直後は null */
export const useMyWard = (): string | null =>
  useSyncExternalStore(subscribe, read, () => null);

/** 自分の区を残す（null なら消す）。保存できなければ false */
export function saveMyWard(ward: string | null): boolean {
  try {
    if (ward) localStorage.setItem(MY_WARD_KEY, ward);
    else localStorage.removeItem(MY_WARD_KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}
