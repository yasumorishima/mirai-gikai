import { Tags } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { Phrased } from "@/lib/phrase/phrased";
import { ThemeLabelText } from "../../client/components/theme-label-text";
import { splitThemeLabel } from "../../shared/utils/theme-label";
import type { ThemeCount } from "../../shared/utils/ward-themes";

/** 区の議案の、テーマごとの数の棒。押すとそのテーマだけに絞る */
export function WardThemesNav({
  themes,
  activeId,
  hrefOf,
}: {
  themes: readonly ThemeCount[];
  /** いま絞っているテーマ */
  activeId?: string;
  /** そのテーマに絞った住所（渡さなければ全部のテーマ） */
  hrefOf: (tagId?: string) => string;
}) {
  if (themes.length < 2) return null;
  const max = themes[0].count;
  return (
    <nav aria-label="この区の議案のテーマ">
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
            <IconLabel icon={Tags}>この区の議案のテーマ</IconLabel>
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
            1つの議案に、テーマが2つ以上付いていることがあります。
          </p>
          <div role="list" className="flex flex-col gap-1.5">
            {themes.map(({ id, label, count }) => (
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
                  <span className="flex items-baseline justify-between gap-2 text-sm font-bold">
                    <ThemeLabelText label={label} />
                    <span className="shrink-0">{count}件</span>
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
