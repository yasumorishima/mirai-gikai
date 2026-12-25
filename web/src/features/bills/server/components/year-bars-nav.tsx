import { CalendarDays, Pointer } from "lucide-react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { SELECTED_FILL_CLASS } from "@/components/press-style";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { Phrased } from "@/lib/phrase/phrased";
import { YEAR_BARS_ANCHOR } from "@/lib/routes";
import { YearFocus, YearLink } from "../../client/components/year-link";
import { eraYear } from "../../shared/utils/ward-years";
import {
  mostYearNote,
  partialYearNote,
  type YearCount,
  yearBarHeight,
} from "../../shared/utils/year-counts";

interface YearBarsNavProps {
  years: YearCount[];
  /** いま絞っている年（西暦）。無しは全部の年 */
  current?: number;
  /** その年に絞った一覧の住所（年を渡さなければ全部の年）。押したあと、棒とその下の一覧が一緒に見える所へ動く */
  hrefOf: (year?: number) => string;
  /** 結果の件数の id */
  resultsId: string;
  /** 数え方の断り書き（年の断り書きの前に出す） */
  countNote?: string;
}

/**
 * 探した議案（言葉・テーマ・区）の数を年ごとの棒で見せ、棒を押すとその年に絞る。
 * 結果を先に見せたいので畳んでおき、年で絞っているあいだは開いて出す。
 * 議案のある年が 1 つだけなら、絞っても同じなので出さない。
 */
export function YearBarsNav({
  years,
  current,
  hrefOf,
  resultsId,
  countNote = "",
}: YearBarsNavProps) {
  if (years.filter((y) => y.count > 0).length < 2) return null;
  const max = Math.max(...years.map((y) => y.count));
  const note =
    countNote + partialYearNote(years, Number(todayInJapan().slice(0, 4)));
  const bars = (
    <>
      {/* 絞ったあとは案内を出さず、結果が近くに見えるようにする */}
      {current ? (
        <YearLink
          href={hrefOf()}
          className="flex min-h-12 items-center self-start text-base font-bold text-primary-accent underline"
        >
          <span>全部の年を見る</span>
        </YearLink>
      ) : (
        <p className="flex items-center gap-2 rounded-2xl bg-mirai-surface-grouped px-4 py-3 text-base font-bold">
          <Pointer
            className="size-5 shrink-0 text-primary-accent"
            aria-hidden="true"
          />
          <span>
            <Phrased text="年を押すと、その年の議案だけを下に出します" />
          </span>
        </p>
      )}
      {/* 狭い画面でブラウザの文字をとても大きくしたときは、重ならないよう横に送る */}
      {/* <li> を使わない：ふりがなが <li> の中身を書き換え、押したあとの動きが効かなくなる */}
      {/* relative：読み上げ用の「件」（absolute）が枠の外へ出て、ページが横に動くのを防ぐ */}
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
            {y.count > 0 ? (
              <YearLink
                href={hrefOf(y.year)}
                current={y.year === current}
                className={`flex w-full flex-col rounded-lg border border-mirai-press-border overflow-hidden pt-1 transition-colors hover:bg-mirai-press-hover ${
                  y.year === current
                    ? "bg-white ring-3 ring-primary-accent ring-inset"
                    : "bg-mirai-press"
                }`}
              >
                <YearBar {...y} max={max} selected={y.year === current} />
              </YearLink>
            ) : (
              <span className="flex w-full flex-col rounded-lg border border-dashed border-mirai-border pt-1">
                <YearBar {...y} max={max} />
              </span>
            )}
          </div>
        ))}
      </div>
      {note && (
        <p className="text-xs text-mirai-text-secondary">
          <Phrased text={note} />
        </p>
      )}
    </>
  );
  const most = mostYearNote(years);
  return (
    <nav
      // 別の年・別のテーマへ移ったときと、「詳しく」の切り替えで件数が変わったときは作り直す
      // （ふりがなが付いた文字を React が書き換えると、古い数が残ったり、ページが落ちたりする）
      key={`${hrefOf(current)}\n${years.map((y) => y.count).join()}`}
      id={YEAR_BARS_ANCHOR}
      aria-labelledby="year-bars-heading"
      className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white px-4 py-2.5 print:hidden"
    >
      <YearFocus
        href={hrefOf(current)}
        navId={YEAR_BARS_ANCHOR}
        resultsId={resultsId}
      />
      <details open={current !== undefined} className="flex flex-col">
        <summary className={FOLD_SUMMARY_CLASS}>
          <span className="flex min-w-0 flex-col">
            <h2 id="year-bars-heading" className="text-base font-bold">
              <IconLabel icon={CalendarDays}>年ごとの議案の数</IconLabel>
            </h2>
            {most && <span className="text-sm font-normal">{most}</span>}
          </span>
          <FoldMark />
        </summary>
        <div className="flex flex-col gap-2 pt-2">{bars}</div>
      </details>
    </nav>
  );
}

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
          className="w-3/5 max-w-10 rounded-t-sm bg-mirai-mark [print-color-adjust:exact]"
          style={{
            height: `${yearBarHeight(count, max) * (short ? 0.75 : 0.8)}%`,
          }}
        />
      </span>
    </span>
  );
}
