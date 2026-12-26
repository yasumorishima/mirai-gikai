"use client";

import type { Route } from "next";
import Form from "next/form";
import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import { routes } from "@/lib/routes";

/** 押して移っている途中の行き先（戻る・進むでは入らない） */
let pressedHref: string | null = null;
/** 言葉で探したとき（どの住所になるかは <form> が決める） */
const ANY_HREF = "*";

interface FilterLinkProps {
  href: string;
  /** いま選んでいる物か */
  current?: boolean;
  /** 検索エンジンにたどらせない（組み合わせは数がとても多い） */
  nofollow?: boolean;
  className: string;
  children: ReactNode;
}

/** 条件を変えるリンク。押したあとのキーボードの位置は FilterFocus が移す */
export function FilterLink({
  href,
  current = false,
  nofollow = false,
  className,
  children,
}: FilterLinkProps) {
  return (
    <Link
      href={href as Route}
      aria-current={current ? "true" : undefined}
      rel={nofollow ? "nofollow" : undefined}
      // 数が多いので、押す前に読みに行かない
      prefetch={false}
      onNavigate={() => {
        // いまの条件の押し直しでは、欄が作り直されない
        if (!current) pressedHref = href;
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

/**
 * 言葉で探す欄の <form>。探すと欄が作り直され、キーボードの位置が消えるので、
 * 結果へ移すよう FilterFocus に知らせる
 */
export function SearchForm({
  defaultValue,
  className,
  children,
}: {
  /** いま探している言葉（同じ言葉で探し直しても、画面は変わらない） */
  defaultValue: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <Form
      action={routes.search()}
      role="search"
      onSubmit={(e) => {
        const word = new FormData(e.currentTarget).get("q");
        if (String(word).trim() !== defaultValue) pressedHref = ANY_HREF;
      }}
      className={className}
    >
      {children}
    </Form>
  );
}

/**
 * 条件を変えると「しぼる」の欄が作り直され、キーボードの位置が消えるので、
 * 何件になったかの文字へ移す（読み上げでも、押した結果がすぐ分かる）。
 */
export function FilterFocus({
  href,
  targetIds,
}: {
  /** いまの条件の住所 */
  href: string;
  /** 移す先（空白区切り。初めに見つかったもの） */
  targetIds: string;
}) {
  useEffect(() => {
    if (pressedHref !== href && pressedHref !== ANY_HREF) return;
    pressedHref = null;
    targetIds
      .split(" ")
      .map((id) => document.getElementById(id))
      .find((el) => el !== null)
      ?.focus({ preventScroll: true });
  }, [href, targetIds]);
  return null;
}
