"use client";

import { useEffect, useLayoutEffect } from "react";

const STATE_KEY = "openFolds";

const folds = () =>
  Array.from(document.querySelectorAll<HTMLDetailsElement>("details[id]"));

/** # の先が折りたたみなら、その折りたたみ */
function foldOfHash(hash: string): HTMLDetailsElement | null {
  const el = document.getElementById(hash.slice(1));
  return el instanceof HTMLDetailsElement ? el : null;
}

/**
 * id の付いた折りたたみ（<details id>）のあるページに 1 つ置く。
 * - # のリンクで来たら、その折りたたみを開く（閉じた行へ移るだけだと、何も起きないように見える）
 * - どれを開いていたかを履歴に残し、議案のページから戻ったときに同じ形に戻す
 *   （# には残さない。付いていると、戻ったときに読んでいた所でなく見出しへ飛ぶので、移る前に外す）
 */
export function FoldMemory() {
  // 戻ったときの位置合わせより先に開く
  useLayoutEffect(() => {
    const saved: unknown = window.history.state?.[STATE_KEY];
    if (Array.isArray(saved)) {
      for (const fold of folds()) fold.open = saved.includes(fold.id);
      return;
    }
    const target = foldOfHash(window.location.hash);
    if (target) target.open = true;
  }, []);

  useEffect(() => {
    // # へ移ると履歴の印（Next.js が使う）が消えるので、移る前のものを付け直す
    let lastState = window.history.state;
    let timer: number | undefined;

    const save = (url?: string) => {
      const open = folds()
        .filter((fold) => fold.open)
        .map((fold) => fold.id);
      const state = window.history.state ?? lastState;
      window.history.replaceState({ ...state, [STATE_KEY]: open }, "", url);
    };
    const onToggle = (event: Event) => {
      if (event.target instanceof HTMLDetailsElement && event.target.id) save();
    };
    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (!link) return;
      if (!link.getAttribute("href")?.startsWith("#")) {
        // ほかのページへ移る前に、もう一度残す（「詳しく」の切り替えなどで消えていることがある）。
        // # は外す（戻ったときに、読んでいた所へ戻れるように）
        save(window.location.pathname + window.location.search);
        return;
      }
      lastState = window.history.state ?? lastState;
      const target = foldOfHash(link.hash);
      if (target) target.open = true;
      window.clearTimeout(timer);
      // キーボードと読み上げの位置は、ブラウザが移り終わってから合わせる
      timer = window.setTimeout(() => {
        save();
        target?.querySelector("summary")?.focus({ preventScroll: true });
      }, 50);
    };
    // アドレス欄などで # だけが変わったとき
    const onHashChange = () => {
      const target = foldOfHash(window.location.hash);
      if (target) target.open = true;
    };

    // toggle は親へ伝わらないので、捕まえる側で受ける
    document.addEventListener("toggle", onToggle, true);
    // リンクの動きより先に受ける
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
