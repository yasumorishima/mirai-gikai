import { Tags } from "lucide-react";
import type { Route } from "next";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import {
  mostThemeNote,
  type ThemeCount,
} from "@/features/council-sessions/shared/utils/theme-counts";
import { Phrased } from "@/lib/phrase/phrased";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { ThemeLabelText } from "../../client/components/theme-label-text";

/** テーマごとの数を棒で見せ、押すとそのテーマだけに絞る（請願・条例の一覧で使う）。畳んでおく */
export function ThemeCountNav({
  id,
  counts,
  activeTagId,
  hrefOf,
}: {
  id: string;
  counts: readonly ThemeCount[];
  /** いま絞っているテーマ */
  activeTagId?: string;
  hrefOf: (tagId: string) => string;
}) {
  const shown = counts.filter((c) => c.count > 0);
  if (shown.length < 2) return null;
  const max = Math.max(...shown.map((c) => c.count));
  const most = mostThemeNote(shown);
  return (
    <nav aria-labelledby={`${id}-heading`} className="print:hidden">
      <details
        id={id}
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2 id={`${id}-heading`} className="text-lg font-bold">
            <IconLabel icon={Tags}>テーマで選ぶ</IconLabel>
          </h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          <span className="text-sm text-mirai-text">
            <Phrased
              text={
                most
                  ? `いちばん多いのは${most}`
                  : `${shown.length}のテーマから選べます`
              }
            />
          </span>
        </summary>
        <div className="flex flex-col gap-2 px-3 pb-4">
          <div role="list" className="grid gap-1.5 md:grid-cols-2">
            {shown.map(({ tag, count }) => {
              const active = tag.id === activeTagId;
              return (
                <div role="listitem" key={tag.id}>
                  <Link
                    href={hrefOf(tag.id) as Route}
                    rel={crawlRel(hrefOf(tag.id))}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 flex-col justify-center gap-1 rounded-xl px-3 py-2 text-sm font-bold ${
                      active ? PRESS_SELECTED_CLASS : PRESS_CLASS
                    }`}
                  >
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <ThemeLabelText label={tag.label} />
                      <span className="ml-auto">{`${count}件`}</span>
                    </span>
                    <span aria-hidden="true" className="block h-3 w-full">
                      <span
                        className={`block h-full rounded-r-full [print-color-adjust:exact] forced-colors:bg-[CanvasText] ${
                          active ? "bg-primary-foreground" : "bg-mirai-mark"
                        }`}
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
          <p className="px-1 text-sm">
            <Phrased text="1つに、テーマが2つ以上付いていることがあります。" />
          </p>
        </div>
      </details>
    </nav>
  );
}
