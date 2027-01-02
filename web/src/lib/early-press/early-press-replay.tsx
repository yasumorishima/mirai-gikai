"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { type EarlyPress, replayEarlyPresses } from "./early-press";

/**
 * 動き始めてから押し直すまでの時間。ほかの部品が、保存された設定（詳しく・しおりなど）を
 * 読んで描き直し終わるのを待つ（読む前に押すと、「入」の人が切ろうとしたのに「入」のまま）。
 * useEffect の中で押すと、押した先がその場で描き直せず、フォーカスの行き先を失う
 */
const SETTLE_MS = 100;

/** スクリプトが届く前に押されたボタンを、動き始めたらすぐに押し直す */
export function EarlyPressReplay() {
  const presses = useRef<EarlyPress[]>([]);

  // 覚えるのをやめるのは、React が押しものを受け取り始めるのと同じとき（useEffect では遅れる）
  useLayoutEffect(() => {
    presses.current.push(...(window.__takeEarlyPresses?.() ?? []));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(
      () => replayEarlyPresses(presses.current.splice(0)),
      SETTLE_MS
    );
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
