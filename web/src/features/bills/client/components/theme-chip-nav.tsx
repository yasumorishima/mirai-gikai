import { ChevronDown, Tags } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { IconLabel } from "@/components/icon-label";
import { routes } from "@/lib/routes";
import type { ThemeChip } from "../../shared/utils/theme-chips";
import { splitThemeLabel } from "../../shared/utils/theme-label";

interface ThemeChipNavProps {
  chips: ThemeChip[];
  /** いま見ているテーマ（テーマの一覧のページで色を変える） */
  activeTagId?: string;
  heading?: string;
  /** 畳んでおく（結果を出しているページで、結果を先に見せる） */
  collapsed?: boolean;
}

/**
 * 「・」のあとでだけ折り返す（「道／路」や、絵文字だけが次の行に行くのを防ぐ）。
 * 絵文字は画面読み上げで読まない（「赤ちゃん」などと読まれるため）
 */
function ThemeLabel({ label }: { label: string }) {
  const { text, emoji } = splitThemeLabel(label);
  const parts = text.split("・");
  return parts.map((part, i) => (
    // 並びは変わらないので、位置を key にしてよい
    // biome-ignore lint/suspicious/noArrayIndexKey: 並びが変わらない
    <Fragment key={i}>
      <span className="whitespace-nowrap">
        {part}
        {i < parts.length - 1 && "・"}
        {i === parts.length - 1 && emoji && (
          <span aria-hidden="true">{emoji}</span>
        )}
      </span>
      {i < parts.length - 1 && <wbr />}
    </Fragment>
  ));
}

/**
 * テーマのボタン。押すと、そのテーマの議案の一覧（新しい定例会から）へ移る。
 */
export function ThemeChipNav({
  chips,
  activeTagId,
  heading = "テーマで探す",
  collapsed = false,
}: ThemeChipNavProps) {
  if (chips.length === 0) return null;

  if (collapsed) {
    return (
      <nav aria-label={heading}>
        <details className="group/theme">
          <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-base font-bold [&::-webkit-details-marker]:hidden">
            <IconLabel icon={Tags}>{heading}</IconLabel>
            <ChevronDown
              className="h-5 w-5 transition-transform group-open/theme:rotate-180"
              aria-hidden
            />
          </summary>
          <ThemeChipList chips={chips} activeTagId={activeTagId} />
        </details>
      </nav>
    );
  }

  return (
    <nav aria-label={heading} className="flex flex-col gap-2">
      <h2 className="text-base font-bold">
        <IconLabel icon={Tags}>{heading}</IconLabel>
      </h2>
      <ThemeChipList chips={chips} activeTagId={activeTagId} />
    </nav>
  );
}

function ThemeChipList({
  chips,
  activeTagId,
}: Pick<ThemeChipNavProps, "chips" | "activeTagId">) {
  return (
    // 列の数は決めず、ボタンが 8.5rem より狭くならない数だけ並べる
    // （本文の幅は広い画面でも 600px ほどなので、5 列にすると字が枠からはみ出す）
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
      {chips.map((chip) => {
        const active = chip.id === activeTagId;
        return (
          <li key={chip.id} className="flex">
            <Link
              href={routes.searchByTag(chip.id) as Route}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug transition-colors ${
                active
                  ? "bg-mirai-gradient text-black"
                  : "bg-mirai-surface-grouped text-mirai-text hover:bg-mirai-surface-muted"
              }`}
            >
              <span>
                <ThemeLabel label={chip.label} />
              </span>
              <span className="text-sm font-medium text-mirai-text-secondary">
                {chip.count}件
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
