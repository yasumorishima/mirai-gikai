"use client";

import { useEffect } from "react";
import type { SavedBill } from "../../shared/utils/saved-bills";
import { recordRecentBill } from "../hooks/use-saved-bills";

/** 議案のページに置く。開いた議案を「最近見た議案」に足す（ブラウザの中だけ） */
export function RecordRecentBill({ id, title, session }: SavedBill) {
  useEffect(() => {
    recordRecentBill({ id, title, session });
  }, [id, title, session]);
  return null;
}
