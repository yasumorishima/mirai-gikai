"use client";

import type { ReactNode } from "react";

/**
 * レイアウトの children（ページ）を、そのまま返すだけの入れ物。
 *
 * Next 15.5 が同梱する React（19.2.0-canary-0bdb9206-20250818）には、
 * hydrate の途中で `<main>` などの要素の子（RSC で後から届くページなど）が待ちに
 * 入ってやり直すとき、DOM の読み位置を戻さない不具合がある
 * （facebook/react#35494 で修正・Next 16.4 から同梱）。
 * JS が早く届いた回だけ React のエラー #418 が出て、body を作り直していた。
 * 間に関数コンポーネントを挟むと、やり直すのはこちらになり DOM を取らないので起きない。
 * HTML は変わらない。Next を上げて修正済みの React になったら外してよい。
 */
export function RouteSlot({ children }: { children: ReactNode }) {
  return children;
}
