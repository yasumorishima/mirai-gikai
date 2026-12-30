import { Tags } from "lucide-react";
import type { Route } from "next";
import { Fragment } from "react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import type { ThemeChip } from "../../shared/utils/theme-chips";
import { splitThemeLabel } from "../../shared/utils/theme-label";
import { ThemeIcon } from "./theme-icon";

/**
 * 「・」のあとでだけ折り返す（「道／路」のように語の途中で切れないように）。
 * 前に線の絵を添える（絵は読み上げない）
 */
export function ThemeLabel({ label }: { label: string }) {
  const { text, emoji } = splitThemeLabel(label);
  const parts = text.split("・");
  return parts.map((part, i) => (
    // 並びは変わらないので、位置を key にしてよい
    // biome-ignore lint/suspicious/noArrayIndexKey: 並びが変わらない
    <Fragment key={i}>
      <span className="whitespace-nowrap">
        {i === 0 && <ThemeIcon text={text} emoji={emoji} />}
        {part}
        {i < parts.length - 1 && "・"}
      </span>
      {i < parts.length - 1 && <wbr />}
    </Fragment>
  ));
}

/** テーマのボタン。押すと、そのテーマの議案の一覧へ移る。区や種類と同じく、いつも畳んでおく */
export function ThemeChipNav({ chips }: { chips: ThemeChip[] }) {
  if (chips.length === 0) return null;
  return (
    <nav aria-label="テーマで探す">
      <details>
        <summary className={FOLD_SUMMARY_CLASS}>
          <IconLabel icon={Tags}>テーマで探す</IconLabel>
          <FoldMark />
        </summary>
        <ThemeChipList chips={chips} />
      </details>
    </nav>
  );
}

/** テーマのボタンの並び */
export function ThemeChipList({ chips }: { chips: ThemeChip[] }) {
  return (
    // 列の数は決めず、ボタンが 8.5rem より狭くならない数だけ並べる
    // md からは絵を文字の上に置いて幅を詰める。標準の字なら 10 のテーマが 5 つずつ 2 段にそろう（大きい字では列が減る）
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div
      role="list"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] md:grid-cols-[repeat(auto-fill,minmax(6.9rem,1fr))] gap-2"
    >
      {chips.map((chip) => (
        <div role="listitem" key={chip.id} className="flex">
          <Link
            href={routes.searchByTag(chip.id) as Route}
            className={`flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-2.5 md:px-2 py-2 text-[0.9375rem] font-bold leading-snug md:[&_svg]:mb-1 md:[&_svg]:block ${PRESS_CLASS}`}
          >
            <span>
              <ThemeLabel label={chip.label} />
            </span>
            <span className="text-sm font-medium">{chip.count}件</span>
          </Link>
        </div>
      ))}
    </div>
  );
}
