"use client";

import type { Route } from "next";
import Form from "next/form";
import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";

/** 押して移っている途中の行き先（戻る・進むでは入らない） */
let pressedHref: string | null = null;
/** 言葉で探したとき（どの住所になるかは <form> が決める） */
const ANY_HREF = "*";

interface FilterLinkProps {
  href: string;
  /** いま選んでいる物か */
  current?: boolean;
  className: string;
  children: ReactNode;
}

/** ページの中身が変わったら、位置を結果へ移すよう FilterFocus に知らせる */
export function expectNewResults() {
  pressedHref = ANY_HREF;
}

/** 条件を変えるリンク。押したあとのキーボードの位置は FilterFocus が移す */
export function FilterLink({
  href,
  current = false,
  className,
  children,
}: FilterLinkProps) {
  return (
    <Link
      href={href as Route}
      aria-current={current ? "true" : undefined}
      rel={crawlRel(href)}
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
  level,
  targetIds,
}: {
  /** いまの条件の住所 */
  href: string;
  /** 「詳しく」かどうか（切り替えて探し直したときも移す） */
  level: string;
  /** 移す先（空白区切り。初めに見つかったもの） */
  targetIds: string;
}) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: level は、切り替わったときにもう一度見るため
  useEffect(() => {
    if (pressedHref !== href && pressedHref !== ANY_HREF) return;
    pressedHref = null;
    targetIds
      .split(" ")
      .map((id) => document.getElementById(id))
      .find((el) => el !== null)
      ?.focus({ preventScroll: true });
  }, [href, level, targetIds]);
  return null;
}
