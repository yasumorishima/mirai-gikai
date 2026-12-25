import { Tags } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { Phrased } from "@/lib/phrase/phrased";
import { ThemeLabelText } from "../../client/components/theme-label-text";
import { splitThemeLabel } from "../../shared/utils/theme-label";
import type { ThemeCount } from "../../shared/utils/ward-themes";

/** 区や種類で探した議案の、テーマごとの数の棒。押すとそのテーマだけに絞る */
export function ResultThemesNav({
  heading,
  themes,
  activeId,
  hrefOf,
}: {
  /** 「この区の議案のテーマ」 */
  heading: string;
  themes: readonly ThemeCount[];
  /** いま絞っているテーマ */
  activeId?: string;
  /** そのテーマに絞った住所（渡さなければ全部のテーマ） */
  hrefOf: (tagId?: string) => string;
}) {
  if (themes.length < 2) return null;
  const max = themes[0].count;
  const hasAdopted = themes.some((t) => t.adopted !== undefined);
  return (
    <nav aria-label={heading}>
      <details
        // 絞ったら作り直して開いておく（ほかのテーマも選べるように）。
        // 区や年で件数が変わったときも作り直す（ふりがなが付いた文字は React が書き換えられない）
        key={[
          hrefOf(activeId),
          ...themes.map((t) => `${t.id}${t.count}`),
        ].join()}
        open={activeId !== undefined}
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
          {activeId !== undefined && (
            <Link
              href={hrefOf() as Route}
              className="flex min-h-11 items-center self-start text-base font-bold text-primary-accent underline underline-offset-4"
            >
              <span>全部のテーマを見る</span>
            </Link>
          )}
          <p className="text-sm text-mirai-text">
            {`1つの${hasAdopted ? "請願" : "議案"}に、テーマが2つ以上付いていることがあります。`}
          </p>
          {hasAdopted && (
            <p className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="h-3 w-6 shrink-0 rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
              />
              <span>
                <Phrased text="色のついた所が、採択された請願です" />
              </span>
            </p>
          )}
          <div role="list" className="flex flex-col gap-1.5">
            {themes.map(({ id, label, count, adopted }) => (
              <div role="listitem" key={id}>
                <Link
                  href={hrefOf(id) as Route}
                  aria-current={id === activeId ? "page" : undefined}
                  className={`flex min-h-12 flex-col justify-center gap-1 rounded-xl border px-3 py-2 ${
                    id === activeId
                      ? "border-primary-accent bg-white ring-2 ring-primary-accent ring-inset"
                      : "border-mirai-press-border bg-mirai-press hover:bg-mirai-press-hover"
                  }`}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-bold">
                    <ThemeLabelText label={label} />
                    <span className="ml-auto">
                      {adopted === undefined
                        ? `${count}件`
                        : `${count}件のうち採択${adopted}件`}
                    </span>
                  </span>
                  {adopted === undefined ? (
                    <span aria-hidden="true" className="block h-2 w-full">
                      <span
                        className="block h-full rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="block h-3 overflow-hidden rounded-r-full border border-mirai-mark bg-white"
                      style={{ width: `${(count / max) * 100}%` }}
                    >
                      <span
                        className="block h-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                        style={{ width: `${(adopted / count) * 100}%` }}
                      />
                    </span>
                  )}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </details>
    </nav>
  );
}
