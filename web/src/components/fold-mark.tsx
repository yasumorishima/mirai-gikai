import { ChevronDown } from "lucide-react";

/** FoldMark を右端に置く、1 行の <summary>。行のどこを押しても開く */
export const FOLD_SUMMARY_CLASS =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-base font-bold text-black big-text:flex-wrap big-text:py-2 [&::-webkit-details-marker]:hidden";

/**
 * 折りたたみ（<details>）の <summary> の右端に置く印。
 * 矢印だけでは押せると気づきにくいので、「開く」「閉じる」の文字を添える。
 * 開いているかどうかは <summary> が読み上げに伝えるので、ここは読み上げない。
 * 開閉での切り替えは globals.css に書く（class に「>」があると、ふりがなの問い合わせで壊れる）。
 */
export function FoldMark() {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center gap-1 rounded-full border border-mirai-press-border bg-mirai-press py-1 pr-2 pl-3 text-sm font-bold text-primary-accent print:hidden"
    >
      <span className="fold-mark-open">開く</span>
      <span className="fold-mark-close">閉じる</span>
      <ChevronDown className="fold-mark-arrow size-5 transition-transform" />
    </span>
  );
}
