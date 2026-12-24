"use client";

import { ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import { PRESS_CLASS } from "./press-style";

/**
 * ページの中の # へ移ると、履歴に Next.js の印が無くなり、次のページから戻ったときに
 * 読み直しになって読んでいた位置を失う。移ったあとに、元の印を付け直す
 */
function keepHistoryState() {
  const state = window.history.state;
  if (!state) return;
  window.setTimeout(() => {
    if (!window.history.state) window.history.replaceState(state, "");
  }, 50);
}

/** 長い一覧の終わりから、しぼり込みや探す欄へ戻るボタン（targetId は同じページの中の id） */
export function JumpBackLink({
  targetId,
  children,
}: {
  targetId: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${targetId}`}
      onClick={keepHistoryState}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-bold print:hidden ${PRESS_CLASS}`}
    >
      <ArrowUp className="size-5 shrink-0 text-primary-accent" aria-hidden />
      <span>{children}</span>
    </a>
  );
}
