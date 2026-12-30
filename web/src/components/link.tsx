import type { Route } from "next";
import NextLink, { type LinkProps } from "next/link";
import type { ComponentProps } from "react";

/**
 * サイトの中のリンク。next/link の代わりに、いつもこれを使う（じかに読み込むと lint で止まる）。
 * next/link は、画面に入っただけで行き先を読みに行く。1 ページにリンクが何十もあり、
 * 開いて下まで送るだけでサーバーが何十回も動くので、押すまで読みに行かない
 */
export default function Link<T extends string>(
  props: Omit<LinkProps<T>, "prefetch"> &
    Omit<ComponentProps<"a">, keyof LinkProps<Route>>
) {
  return <NextLink {...(props as LinkProps<T>)} prefetch={false} />;
}
