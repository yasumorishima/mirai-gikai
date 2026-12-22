import { useSyncExternalStore } from "react";
import { isPageTranslated, subscribePageTranslation } from "./page-translation";

/** ブラウザの翻訳で訳されているか */
export function usePageTranslated(): boolean {
  return useSyncExternalStore(
    subscribePageTranslation,
    isPageTranslated,
    () => false
  );
}
