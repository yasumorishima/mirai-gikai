import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** FoldMark を右端に置く、1 行の <summary>。行のどこを押しても開く */
export const FOLD_SUMMARY_CLASS =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-base font-bold text-black big-text:flex-wrap big-text:py-2 large-font:max-[359px]:flex-wrap large-font:max-[359px]:py-2 [&::-webkit-details-marker]:hidden";

/** 見出しと、閉じたままでも読める一言を左に、FoldMark（row-span-2 で包む）を右に置く <summary> */
export const FOLD_SUMMARY_GIST_CLASS =
  "grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 p-4 big-text:grid-cols-1 big-text:justify-items-start [&::-webkit-details-marker]:hidden";

/**
 * 折りたたみ（<details>）の <summary> の右端に置く印。
 * 矢印だけでは押せると気づきにくいので、「開く」「閉じる」の文字を添える。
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
