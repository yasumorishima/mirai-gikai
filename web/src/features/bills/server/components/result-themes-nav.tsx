import { Tags } from "lucide-react";
import type { Route } from "next";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { ThemeLabelText } from "../../client/components/theme-label-text";
import { splitThemeLabel } from "../../shared/utils/theme-label";
import type { ThemeCount } from "../../shared/utils/ward-themes";

/** 区の議案の、テーマごとの数の棒。押すとそのテーマだけに絞る */
export function ResultThemesNav({
  heading,
  themes,
  hrefOf,
}: {
  /** 「この区の議案のテーマ」 */
  heading: string;
  themes: readonly ThemeCount[];
  /** そのテーマに絞った住所 */
  hrefOf: (tagId: string) => string;
}) {
  if (themes.length < 2) return null;
  const max = themes[0].count;
  return (
    <nav aria-label={heading}>
      <details
        // 区で件数が変わったときも作り直す（ふりがなが付いた文字は React が書き換えられない）
        key={themes.map((t) => hrefOf(t.id) + t.count).join()}
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2 className="text-base font-bold">
            <IconLabel icon={Tags}>{heading}</IconLabel>
          </h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          <span className="text-sm text-mirai-text">
            <Phrased
              text={`多い順に、${themes
                .slice(0, 2)
                .map((t) => `${splitThemeLabel(t.label).text}${t.count}件`)
                .join("、")}など`}
            />
          </span>
        </summary>
        <div className="flex flex-col gap-1.5 px-4 pb-4">
          <p className="text-sm text-mirai-text">
            1つの議案に、テーマが2つ以上付いていることがあります。
          </p>
          <div role="list" className="flex flex-col gap-1.5">
            {themes.map(({ id, label, count }) => (
              <div role="listitem" key={id} className="break-inside-avoid">
                <Link
                  href={hrefOf(id) as Route}
                  rel={crawlRel(hrefOf(id))}
                  className={`flex min-h-12 flex-col justify-center gap-1 rounded-xl px-3 py-2 ${PRESS_CLASS}`}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-bold">
                    <ThemeLabelText label={label} />
                    <span className="ml-auto">{`${count}件`}</span>
                  </span>
                  <span aria-hidden="true" className="block h-2 w-full">
                    <span
                      className="block h-full rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                      style={{ width: `${(count / max) * 100}%` }}
                    />
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </details>
    </nav>
  );
}
