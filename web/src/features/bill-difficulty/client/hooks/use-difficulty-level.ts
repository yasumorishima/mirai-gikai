"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTY_VIEW_COOKIE_NAME,
  type DifficultyLevelEnum,
} from "../../shared/types";
import { parseDifficultyLevel } from "../../shared/utils/parse-difficulty-level";

export const DIFFICULTY_SAVED_EVENT = "difficulty-saved";

function read(): DifficultyLevelEnum {
  const found = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${DIFFICULTY_VIEW_COOKIE_NAME}=`));
  return parseDifficultyLevel(found?.split("=")[1]);
}

function subscribe(onChange: () => void) {
  window.addEventListener(DIFFICULTY_SAVED_EVENT, onChange);
  return () => window.removeEventListener(DIFFICULTY_SAVED_EVENT, onChange);
}

/** いま選ばれている詳しさ（ためたページでも合うよう、ブラウザで読む） */
export function useDifficultyLevel(): DifficultyLevelEnum {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_DIFFICULTY);
}
