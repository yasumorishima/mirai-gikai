import { ChevronDown } from "lucide-react";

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
      className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary-accent print:hidden"
    >
      <span className="fold-mark-open">開く</span>
      <span className="fold-mark-close">閉じる</span>
      <ChevronDown className="fold-mark-arrow size-5 transition-transform" />
    </span>
  );
}
