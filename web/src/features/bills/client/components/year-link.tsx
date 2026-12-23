"use client";

import type { Route } from "next";
import Link from "next/link";
import { type ReactNode, useEffect } from "react";

/** 押して移っている途中の行き先（戻る・進むでは入らない） */
let pressedHref: string | null = null;

interface YearLinkProps {
  href: string;
  current?: boolean;
  className: string;
  children: ReactNode;
}

/** 年で絞るリンク。押したあとのキーボードの位置は YearFocus が移す */
export function YearLink({
  href,
  current = false,
  className,
  children,
}: YearLinkProps) {
  return (
    <Link
      href={href as Route}
      aria-current={current ? "page" : undefined}
      onNavigate={() => {
        // いまの年の押し直しでは、欄が作り直されない
        if (!current) pressedHref = href;
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

/**
 * 年を押すと棒の欄が作り直され、キーボードの位置が消えるので、
 * 押した年（全部の年なら結果の件数）へ移す。
 */
export function YearFocus({
  href,
  navId,
  resultsId,
}: {
  href: string;
  navId: string;
  resultsId: string;
}) {
  useEffect(() => {
    if (pressedHref !== href) return;
    pressedHref = null;
    const target =
      document.querySelector<HTMLElement>(`#${navId} [aria-current]`) ??
      document.getElementById(resultsId);
    target?.focus({ preventScroll: true });
  }, [href, navId, resultsId]);
  return null;
}
