"use client";

import { useEffect, useLayoutEffect } from "react";

const STATE_KEY = "openFolds";

/** KEEP_FOLDS のリンクを押したときに開いていた折りたたみ（次のページで 1 回だけ使う） */
let kept: string[] | null = null;

const openIds = () =>
  folds()
    .filter((fold) => fold.open)
    .map((fold) => fold.id);

const folds = () =>
  Array.from(document.querySelectorAll<HTMLDetailsElement>("details[id]"));

/** # の先が折りたたみか、その中のものなら、その折りたたみ */
function foldOfHash(hash: string): HTMLDetailsElement | null {
  const el = document.getElementById(hash.slice(1));
  return el?.closest<HTMLDetailsElement>("details[id]") ?? null;
}

/**
 * id の付いた折りたたみ（<details id>）のあるページに 1 つ置く。
 * - # のリンクで来たら、その折りたたみを開く（閉じた行へ移るだけだと、何も起きないように見える）
 * - どれを開いていたかを履歴に残し、議案のページから戻ったときに同じ形に戻す
 *   （# へ移っている間は、履歴の印が無いので残さない。ほかのページへ移る前に HashHistory が付け直す）
 */
export function FoldMemory() {
  // 戻ったときの位置合わせより先に開く
  useLayoutEffect(() => {
    const carried = kept;
    kept = null;
    const saved: unknown = window.history.state?.[STATE_KEY];
    if (Array.isArray(saved)) {
      for (const fold of folds()) fold.open = saved.includes(fold.id);
      return;
    }
    for (const fold of folds()) {
      if (carried?.includes(fold.id)) fold.open = true;
    }
    const target = foldOfHash(window.location.hash);
    if (target) target.open = true;
  }, []);

  useEffect(() => {
    let timer: number | undefined;

    const save = () => {
      const { state } = window.history;
      if (!state) return;
      window.history.replaceState({ ...state, [STATE_KEY]: openIds() }, "");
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
        // ほかのページへ移る前に、もう一度残す（「詳しく」の切り替えなどで消えていることがある）
        save();
        kept = link.hasAttribute("data-keep-folds") ? openIds() : null;
        return;
      }
      const target = foldOfHash(link.hash);
      if (target) target.open = true;
      window.clearTimeout(timer);
      // キーボードと読み上げの位置は、ブラウザが移り終わってから合わせる
      timer = window.setTimeout(() => {
        const el = document.getElementById(link.hash.slice(1));
        // 折りたたみの中の言葉などへ移ったときは、そこへ合わせる
        const spot = el === target ? target?.querySelector("summary") : el;
        if (target) spot?.focus({ preventScroll: true });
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
