"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/**
 * 折りたたみ（<details>）の <summary> の右端に置く印。
 * 矢印だけでは押せると気づきにくいので、「開く」「閉じる」の文字を添える。
 * 長い一覧でページのデータが重くならないよう、端末の側の部品にしている（絵の線を行ごとに送らない）。
 * 開いているかどうかは <summary> が読み上げに伝えるので、ここは読み上げない。
 * 開閉での切り替えは globals.css に書く（class に「>」があると、ふりがなの問い合わせで壊れる）。
 */
export function FoldMark({
  openLabel = "開く",
  closeLabel = "閉じる",
}: {
  /** 日本語でない案内では、その言葉で書く */
  openLabel?: ReactNode;
  closeLabel?: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center gap-1 rounded-full border border-mirai-press-border bg-mirai-press py-1 pr-2 pl-3 text-sm font-bold text-primary-accent print:hidden"
    >
      <span className="fold-mark-open">{openLabel}</span>
      <span className="fold-mark-close">{closeLabel}</span>
      <ChevronDown className="fold-mark-arrow size-5 transition-transform" />
    </span>
  );
}
