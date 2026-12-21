import { useEffect, useRef } from "react";

/** 出してすぐのスクロール（切り替えで画面が動いた分など）は数えない */
export const DISMISS_GRACE_MS = 600;
/** これだけ動かしたら、本文を読み始めたとみなす */
export const DISMISS_SCROLL_PX = 48;

/** 出したときの位置から、閉じるほど動いたか */
export function hasScrolledEnough(startY: number, currentY: number): boolean {
  return Math.abs(currentY - startY) >= DISMISS_SCROLL_PX;
}

/**
 * 画面の下に出す知らせを、スクロールして本文を読み始めたら閉じる。
 * 知らせが本文に重なったまま残らないようにする（読み上げには出した時に伝わっている）。
 *
 * @param active 知らせを出しているか
 * @param onDismiss 閉じる処理
 */
export function useDismissOnScroll(active: boolean, onDismiss: () => void) {
  // 呼ぶ側が毎回新しい関数を渡しても、見張り直さない
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!active) return;
    let startY: number | null = null;
    const grace = window.setTimeout(() => {
      startY = window.scrollY;
    }, DISMISS_GRACE_MS);
    const onScroll = () => {
      if (startY === null) return;
      if (hasScrolledEnough(startY, window.scrollY)) dismissRef.current();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(grace);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active]);
}
