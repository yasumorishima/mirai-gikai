import { usePathname } from "next/navigation";
import { type RefObject, useEffect, useState } from "react";
import {
  COMPACT_TOP_PX,
  type CompactState,
  nextCompact,
} from "./header-compact";

/** 人が画面を動かす操作（mousedown はスクロールバー） */
const USER_MOVE_EVENTS = [
  "wheel",
  "touchmove",
  "keydown",
  "mousedown",
] as const;

/** 画面の動きがこれだけ途切れたら、人が動かした分（指を離したあとの滑りも）は終わり */
const MOVE_END_MS = 300;

/**
 * スマホで読み進めている間だけ、上の帯を細くする（true のとき細い）。
 *
 * 向きを見るのは、人が動かしている間だけ。ひとりでに動いた分（「詳しく」で読んでいた所へ戻す・
 * ふりがなが付いて文がずれる・目次で移る）では変えない。
 * ページの上のほう・別のページへ移ったとき・キーボードで帯の中にいるときは、いつも開く。
 */
export function useHeaderCompact(headerRef: RefObject<HTMLElement | null>) {
  const pathname = usePathname();
  const [compact, setCompact] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: ページを移ったら、開いた形から始める
  useEffect(() => {
    const header = headerRef.current;
    let state: CompactState = { compact: false, anchorY: window.scrollY };
    let moving = false;
    let timer: number | undefined;
    const set = (next: CompactState) => {
      state = next;
      setCompact(next.compact);
    };
    // 端を越えて引っぱった分は数えない
    const readY = () => {
      const bottom = document.documentElement.scrollHeight - window.innerHeight;
      return Math.max(0, Math.min(window.scrollY, bottom));
    };
    const waitForEnd = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        moving = false;
      }, MOVE_END_MS);
    };
    const onUserMove = () => {
      moving = true;
      waitForEnd();
    };
    const onScroll = () => {
      const y = readY();
      if (moving) waitForEnd();
      if (
        y > COMPACT_TOP_PX &&
        (!moving || header?.querySelector(":focus-visible"))
      ) {
        state = { ...state, anchorY: y };
        return;
      }
      set(nextCompact(state, y));
    };
    const onFocus = () => {
      if (header?.querySelector(":focus-visible")) {
        set({ compact: false, anchorY: readY() });
      }
    };

    setCompact(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    for (const type of USER_MOVE_EVENTS) {
      window.addEventListener(type, onUserMove, { passive: true });
    }
    header?.addEventListener("focusin", onFocus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      for (const type of USER_MOVE_EVENTS) {
        window.removeEventListener(type, onUserMove);
      }
      header?.removeEventListener("focusin", onFocus);
    };
  }, [headerRef, pathname]);

  return compact;
}
