import {
  CalendarDays,
  ChevronDown,
  type LucideIcon,
  Map as MapIcon,
  MapPin,
  Shapes,
  Tag,
} from "lucide-react";
import type { Route } from "next";
import type { ReactNode } from "react";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { LatestYearSessions } from "@/features/council-sessions/client/components/session-year-nav";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { MyWardLink } from "@/features/wards/client/components/my-ward-link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillSearchForm } from "../../client/components/bill-search-form";
import { KindChipList } from "../../client/components/kind-chip-nav";
import { ThemeChipList } from "../../client/components/theme-chip-nav";
import { WARD_NOTE, WardChipList } from "../../client/components/ward-chip-nav";
import type { ThemeChip } from "../../shared/utils/theme-chips";
import { eraYear } from "../../shared/utils/ward-years";
import {
  partialYearNote,
  type YearCount,
} from "../../shared/utils/year-counts";
import { getKindChips } from "../loaders/get-bill-kinds";
import { getWardChips } from "../loaders/get-bill-wards";
import { getBillFacets } from "../loaders/search-published-bills";
import { thisYear } from "./year-bars-nav";

/**
 * トップの「議案を探す」。言葉の欄と、4 つのボタン（テーマ・区・年と回・種類）。
 * 押した物だけがボタンの下に開き、ほかは閉じる。
 * 区のまとめ・区の立体地図・定例会ごとの議案への入口は、それぞれのボタンの中にまとめ、
 * 同じ行き先がトップに何度も出ないようにする
 */
export async function HomeSearch({
  themes,
  sessions,
}: {
  themes: ThemeChip[];
  sessions: CouncilSession[];
}) {
  const [{ years }, kinds] = await Promise.all([
    getBillFacets({}),
    getKindChips(),
  ]);
  const wards = getWardChips();
  const yearNote = partialYearNote(years, thisYear());
  return (
    <section
      aria-labelledby="home-search-heading"
      className="flex flex-col gap-2 print:hidden"
    >
      <h2
        id="home-search-heading"
        className="text-[1.375rem] font-bold leading-[1.48] text-black"
      >
        議案を探す
      </h2>
      <div className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4">
        <BillSearchForm />
        <div className="find-folds grid grid-cols-2 gap-2 big-text:grid-cols-1">
          <FindFold id="find-theme" icon={Tag} label="テーマ">
            <ThemeChipList chips={themes} />
          </FindFold>
          <FindFold
            id="find-ward"
            icon={MapPin}
            label={
              <>
                <span className="inline-block">住んでいる</span>
                <span className="inline-block">区</span>
              </>
            }
          >
            <MyWardLink wards={wards.map((c) => c.ward)} />
            <Link
              href={routes.wardMap()}
              className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
            >
              <MapIcon
                className="size-5 shrink-0 text-primary-accent"
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <Phrased text="立体地図で、区ごとの議案の数を見る" />
              </span>
              <RowArrow />
            </Link>
            <WardChipList chips={wards} dense />
            <p className="text-sm text-mirai-text">
              <Phrased text={WARD_NOTE} />
            </p>
          </FindFold>
          <FindFold id="find-year" icon={CalendarDays} label="年・定例会">
            <LatestYearSessions sessions={sessions} />
            <YearChipList years={years} />
            {yearNote && (
              <p className="text-sm text-mirai-text">
                <Phrased text={yearNote} />
              </p>
            )}
          </FindFold>
          <FindFold id="find-kind" icon={Shapes} label="種類">
            <KindChipList chips={kinds} />
          </FindFold>
        </div>
      </div>
    </section>
  );
}

/** 「テーマ ▾」のようなボタン。中身はボタンの並びの下に横いっぱいで開く（.chip-fold・.find-folds） */
function FindFold({
  id,
  icon: Icon,
  label,
  children,
}: {
  /** 開け閉めを覚えておくための名前（FoldMemory） */
  id: string;
  icon: LucideIcon;
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <details name="home-find" id={id} className="chip-fold">
      <summary
        className={`flex min-h-12 w-full cursor-pointer list-none items-center gap-1.5 rounded-xl px-2.5 py-2 text-[0.9375rem] font-bold leading-snug [&::-webkit-details-marker]:hidden ${PRESS_CLASS}`}
      >
        {/* 狭い画面では、名前が折れないように絵を出さない */}
        <Icon
          className="size-[1.125rem] shrink-0 max-[379px]:hidden large-font:max-[429px]:hidden"
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          {label}
          <span className="sr-only">で探す</span>
        </span>
        <ChevronDown aria-hidden className="fold-mark-arrow size-4 shrink-0" />
      </summary>
      <div className="flex flex-col gap-3 border-t border-mirai-border pt-3">
        {children}
      </div>
    </details>
  );
}

/** 年のボタン（新しい年が先）。議案の無い年は出さない */
function YearChipList({ years }: { years: readonly YearCount[] }) {
  const shown = years
    .filter((y) => y.count > 0)
    .sort((a, b) => b.year - a.year);
  if (shown.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 border-t border-mirai-border pt-3">
      <h3 className="text-base font-bold text-black">年ごとの議案</h3>
      {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
      <div
        role="list"
        className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2"
      >
        {shown.map(({ year, count }) => (
          <div role="listitem" key={year} className="flex">
            <Link
              href={routes.searchBy({ year }) as Route}
              className={`flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug ${PRESS_CLASS}`}
            >
              <span className="whitespace-nowrap">{eraYear(year)}</span>
              <span className="text-sm font-medium">
                {count.toLocaleString()}件
              </span>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
