"use client";

import { useEffect } from "react";

/** 同じページかどうかを見分ける、# を除いたアドレス */
const pageUrl = () => window.location.pathname + window.location.search;

/**
 * ページの中の # へ移ったあとでも、次のページから「戻る」で正しく戻れるようにする。
 * サイト全体に 1 つ置く。
 *
 * # へ移ると履歴の印（Next.js が使う）が消え、次のページから戻ったときに
 * アドレスだけが戻って画面が変わらない。ほかのページへ移る直前に、印を付け直す。
 * - 移ってすぐには付け直さない（Next.js が # を覚え、あとで「詳しく」を切り替えたときに、
 *   次のページが途中の位置で開く）
 * - # は外す（付いていると、戻ったときに読んでいた所でなく見出しへ飛ぶ）
 */
export function HashHistory() {
  useEffect(() => {
    let kept: { url: string; state: unknown } | null = null;

    const restore = () => {
      if (!window.location.hash) return;
      const known =
        window.history.state ?? (kept?.url === pageUrl() ? kept.state : null);
      if (known) window.history.replaceState(known, "", pageUrl());
    };
    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (!link) return;
      if (!link.getAttribute("href")?.startsWith("#")) {
        restore();
        return;
      }
      const { state } = window.history;
      if (state) kept = { url: pageUrl(), state };
    };

    // リンクの動きと、折りたたみの記録（FoldMemory）より先に受ける。submit は探す欄
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", restore, true);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", restore, true);
    };
  }, []);

  return null;
}
