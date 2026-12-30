import { CalendarDays } from "lucide-react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { SELECTED_FILL_CLASS } from "@/components/press-style";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { FilterLink } from "../../client/components/filter-link";
import { eraYear } from "../../shared/utils/ward-years";
import {
  partialYearNote,
  type YearCount,
  yearBarHeight,
} from "../../shared/utils/year-counts";

/**
 * 年ごとの数の棒。押すと、その年の議案だけにする。
 * 議案のある年が 1 つだけなら、絞っても同じなので出さない。
 */
export function YearBars({
  years,
  current,
  hrefOf,
  short,
}: {
  years: readonly YearCount[];
  /** いま絞っている年（西暦） */
  current?: number;
  hrefOf: (year: number) => string;
  short?: boolean;
}) {
  const max = Math.max(0, ...years.map((y) => y.count));
  if (max === 0 || (!hasYearChoice(years) && !current)) return null;
  return (
    // 狭い画面でブラウザの文字をとても大きくしたときは、重ならないよう横に送る。
    // <li> を使わない：ふりがなが <li> の中身を書き換え、押したあとの動きが効かなくなる。
    // relative：読み上げ用の「件」（absolute）が枠の外へ出て、ページが横に動くのを防ぐ
    <div
      role="list"
      className="relative flex items-stretch gap-0.5 overflow-x-auto min-[360px]:gap-1 md:gap-2"
    >
      {years.map((y) => (
        <div
          role="listitem"
          key={y.year}
          className="flex min-w-[1.6rem] flex-1"
        >
          {y.count > 0 || y.year === current ? (
            <FilterLink
              href={hrefOf(y.year)}
              current={y.year === current}
              className={`flex w-full flex-col rounded-lg border border-mirai-press-border overflow-hidden pt-1 transition-colors hover:bg-mirai-press-hover ${
                y.year === current
                  ? "bg-white ring-3 ring-primary-accent ring-inset"
                  : "bg-mirai-press"
              }`}
            >
              <YearBar
                {...y}
                max={max}
                selected={y.year === current}
                short={short}
              />
            </FilterLink>
          ) : (
            <span className="flex w-full flex-col rounded-lg border border-dashed border-mirai-border pt-1">
              <YearBar {...y} max={max} short={short} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** 年を選ぶ意味があるか（議案のある年が 2 つ以上） */
export const hasYearChoice = (years: readonly YearCount[]) =>
  years.filter((y) => y.count > 0).length >= 2;

/** 「年で探す」。テーマや区と並べて、畳んでおく */
export function YearSearchNav({ years }: { years: readonly YearCount[] }) {
  if (!hasYearChoice(years)) return null;
  const note = partialYearNote(years, thisYear());
  return (
    <nav aria-label="年で探す">
      <details>
        <summary className={FOLD_SUMMARY_CLASS}>
          <IconLabel icon={CalendarDays}>年で探す</IconLabel>
          <FoldMark />
        </summary>
        <div className="flex flex-col gap-2 pt-1">
          <YearBars
            years={years}
            hrefOf={(year) => routes.searchBy({ year })}
            short
          />
          {note && (
            <p className="text-sm text-mirai-text">
              <Phrased text={note} />
            </p>
          )}
        </div>
      </details>
    </nav>
  );
}

export const thisYear = () => Number(todayInJapan().slice(0, 4));

/** 上から数・棒・年。読み上げは「令和8年 99件」の順になるよう、並びを逆に書く */
export function YearBar({
  year,
  count,
  max,
  selected = false,
  short = false,
}: YearCount & {
  max: number;
  selected?: boolean;
  /** 棒を低くする（たくさん並べるとき） */
  short?: boolean;
}) {
  const [, era, rest] = eraYear(year).match(/^(令和)(.+)$/) ?? [];
  return (
    <span className="flex flex-col-reverse items-center gap-1">
      <span
        className={`flex w-full flex-col items-center border-t border-mirai-border py-1 whitespace-nowrap text-xs leading-tight ${
          selected ? SELECTED_FILL_CLASS : ""
        }`}
      >
        {era ? (
          <>
            <span>{era}</span>
            <span className="font-bold">{rest}</span>
          </>
        ) : (
          <span>{year}</span>
        )}
      </span>
      <span
        className={`flex ${short ? "h-20" : "h-28"} w-full flex-col items-center justify-end`}
      >
        <span className="text-xs font-bold tabular-nums">
          {count}
          <span className="sr-only">件</span>
        </span>
        <span
          aria-hidden="true"
          className="w-3/5 max-w-10 rounded-t-sm bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
          style={{
            height: `${yearBarHeight(count, max) * (short ? 0.75 : 0.8)}%`,
          }}
        />
      </span>
    </span>
  );
}
