"use client";

import { ArrowRight } from "lucide-react";

/**
 * 押すとほかのページへ移る行の、右端の矢印。
 * サーバーで描くと絵の線が行の数だけページのデータに入り、長い一覧が重くなるので、端末の側の部品にする
 */
export function RowArrow() {
  return (
    <ArrowRight
      className="size-5 shrink-0 text-primary-accent"
      aria-hidden="true"
    />
  );
}
