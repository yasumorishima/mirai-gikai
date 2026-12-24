import { useEffect, useRef } from "react";

/** 出してすぐのスクロール（切り替えで画面が動いた分など）は数えない */
export const DISMISS_GRACE_MS = 600;
/** これだけ動かしたら、本文を読み始めたとみなす */
export const DISMISS_SCROLL_PX = 48;

/** 画面が動くキー */
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

/** 画面を動かす操作か（ほかのキーや、スクロールバー以外を押したときは数えない） */
function movesPage(event: Event): boolean {
  if (event.type === "keydown") {
    return SCROLL_KEYS.has((event as KeyboardEvent).key);
  }
  if (event.type === "mousedown") {
    return event.target === document.documentElement;
  }
  return true;
}

/** 人が画面を動かす操作（mousedown はスクロールバー） */
const USER_MOVE_EVENTS = [
  "wheel",
  "touchmove",
  "keydown",
  "mousedown",
] as const;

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
    let ready = false;
    // 人が動かし始めたときの位置。ふりがなが付いて文がずれるなど、
    // ひとりでに動いた分は数えない（知らせを読む前に消えてしまう）
    let startY: number | null = null;
    // 操作の知らせが届くときには画面がもう動いていることがあるので、
    // その前の位置を覚えておいて、そこから数える
    let lastY = window.scrollY;
    const grace = window.setTimeout(() => {
      ready = true;
    }, DISMISS_GRACE_MS);
    const onUserMove = (event: Event) => {
      if (ready && movesPage(event)) startY ??= lastY;
    };
    const onScroll = () => {
      lastY = window.scrollY;
      if (startY !== null && hasScrolledEnough(startY, lastY)) {
        dismissRef.current();
      }
    };
    for (const type of USER_MOVE_EVENTS) {
      window.addEventListener(type, onUserMove, { passive: true });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(grace);
      for (const type of USER_MOVE_EVENTS) {
        window.removeEventListener(type, onUserMove);
      }
      window.removeEventListener("scroll", onScroll);
    };
  }, [active]);
}
