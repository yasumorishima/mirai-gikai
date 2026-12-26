import {
  CalendarDays,
  Funnel,
  Gavel,
  type LucideIcon,
  MapPin,
  Shapes,
  Tags,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { BILL_FILTERS_ANCHOR, routes } from "@/lib/routes";
import { FilterLink } from "../../client/components/filter-link";
import { ThemeLabel } from "../../client/components/theme-chip-nav";
import {
  activeConditions,
  type BillFilters,
  type FacetCounts,
  type FacetKey,
  isIndexable,
  RESULT_FILTERS,
} from "../../shared/utils/bill-filters";
import {
  findSearchKind,
  SEARCH_KINDS,
  type SearchKindInfo,
} from "../../shared/utils/search-kinds";
import { splitThemeLabel } from "../../shared/utils/theme-label";
import {
  partialYearNote,
  type YearCount,
} from "../../shared/utils/year-counts";
import { thisYear, YearBars } from "./year-bars-nav";

/** いまの件数の文字（条件を変えたあと、キーボードの位置を移す） */
export const COUNT_ID = "bill-filters-count";

type Option = { value: string; label: ReactNode; name: string };

/**
 * 探した議案を、年・結果・テーマ・種類・区で絞る欄。どれも組み合わせられる。
 *
 * ボタンの件数は、いまの条件に足したときに出る数。0 件になる物は押せない形にする。
 * 年は棒で見せて畳まない（いちばんよく使うので、絞れると気づけるように）。
 */
export function BillFilterPanel({
  filters,
  counts,
  years,
  total,
  theme,
  kind,
  themes,
  wards,
}: {
  filters: BillFilters;
  counts: FacetCounts;
  years: readonly YearCount[];
  /** いまの条件に合う議案の数 */
  total: number;
  theme?: { label: string };
  kind?: SearchKindInfo;
  themes: readonly { id: string; label: string }[];
  wards: readonly string[];
}) {
  const conditions = activeConditions(filters, { theme, kind });
  const yearNote = [
    filters.result === "split" && findSearchKind("split")?.since?.note,
    partialYearNote(years, thisYear()),
  ]
    .filter(Boolean)
    .join("");
  const here = routes.searchFiltered(filters);
  const facet = { filters, counts };
  return (
    <section
      // 条件か件数が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
      key={`${here}\n${total}\n${years.map((y) => y.count).join()}`}
      id={BILL_FILTERS_ANCHOR}
      aria-labelledby="bill-filters-heading"
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-3 min-[380px]:p-4 print:hidden"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="bill-filters-heading" className="text-lg font-bold">
          <IconLabel icon={Funnel}>しぼる</IconLabel>
        </h2>
        <p
          id={COUNT_ID}
          tabIndex={-1}
          className="text-base font-bold outline-hidden"
        >
          {`${total.toLocaleString()}件`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {conditions.map(({ key, label, without }) => (
          <FilterLink
            key={key}
            href={routes.searchFiltered(without)}
            nofollow={!isIndexable(without)}
            className={`inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full py-1.5 pr-3 pl-4 text-sm font-bold ${PRESS_SELECTED_CLASS}`}
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {label}
              <span className="sr-only">を外す</span>
            </span>
            <X className="size-5 shrink-0" aria-hidden="true" />
          </FilterLink>
        ))}
        {conditions.length > 1 && (
          <FilterLink
            href={routes.search()}
            className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-primary-accent underline underline-offset-4"
          >
            <span>全部外す</span>
          </FilterLink>
        )}
      </div>

      {years.some((y) => y.count > 0) && (
        <div className="flex flex-col gap-2">
          <h3 className="text-base font-bold">
            <IconLabel icon={CalendarDays}>年でしぼる</IconLabel>
          </h3>
          <YearBars
            years={years}
            current={filters.year}
            hrefOf={(year) => routes.searchFiltered({ ...filters, year })}
            short
          />
          {yearNote && (
            <p className="text-xs text-mirai-text-secondary">
              <Phrased text={yearNote} />
            </p>
          )}
        </div>
      )}

      {/* 開いた欄は横いっぱいに広げ、閉じた欄をその前に詰める */}
      <div className="grid grid-flow-dense grid-cols-2 gap-2 large-font:max-[359px]:grid-cols-1 big-text:grid-cols-1">
        <Facet
          {...facet}
          facetKey="result"
          icon={Gavel}
          heading="結果"
          options={RESULT_FILTERS.map(({ key, label }) => ({
            value: key,
            label,
            name: label,
          })).filter(
            ({ value }) =>
              value !== "pending" ||
              value === filters.result ||
              counts.result.has(value)
          )}
          note="「賛否が分かれた」は、可決や不採択などと重なります。会派ごとの賛否の記録がある、2020年9月からの議案だけです。"
        />
        <Facet
          {...facet}
          facetKey="tag"
          icon={Tags}
          heading="テーマ"
          options={themes.map(({ id, label }) => ({
            value: id,
            label: <ThemeLabel label={label} />,
            name: splitThemeLabel(label).text,
          }))}
          note="1つの議案に、テーマが2つ以上付いていることがあります。"
        />
        <Facet
          {...facet}
          facetKey="kind"
          icon={Shapes}
          heading="種類"
          options={SEARCH_KINDS.filter((k) => k.kind !== "split").map(
            ({ kind, label }) => ({ value: kind, label, name: label })
          )}
        />
        <Facet
          {...facet}
          facetKey="ward"
          icon={MapPin}
          heading="区"
          options={wards.map((ward) => ({
            value: ward,
            label: ward,
            name: ward,
          }))}
          note="要約に場所（施設・工事・道路など）の区が書かれた議案だけです。市の全体にかかる議案は入っていません。"
        />
      </div>
    </section>
  );
}

/** 1 つの条件を選ぶ欄。畳んでおき、1 つ開くとほかの欄は閉じる */
function Facet({
  filters,
  counts,
  facetKey,
  icon: Icon,
  heading,
  options,
  note,
}: {
  filters: BillFilters;
  counts: FacetCounts;
  facetKey: Exclude<FacetKey, "year">;
  icon: LucideIcon;
  heading: string;
  options: readonly Option[];
  note?: string;
}) {
  const selected = filters[facetKey];
  const current = options.find(({ value }) => value === selected);
  const box =
    "flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug";
  const hrefOf = (value?: string) => {
    const next = { ...filters, [facetKey]: value };
    return {
      href: routes.searchFiltered(next),
      nofollow: !isIndexable(next),
    };
  };
  return (
    <details
      name="bill-filter"
      className={`rounded-xl border bg-white open:col-span-full ${
        selected
          ? "border-2 border-primary-accent"
          : "border-mirai-press-border"
      }`}
    >
      <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center justify-between gap-x-2 gap-y-1 px-2.5 py-2.5 text-base font-bold [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          {/* スマホの幅では、絵を出すと「選ぶ」が次の行に落ちる */}
          <Icon
            className="hidden size-5 shrink-0 text-primary-accent sm:block"
            aria-hidden="true"
          />
          <span>{heading}</span>
        </span>
        <FoldMark openLabel={selected ? "変える" : "選ぶ"} />
        {current && (
          <span className="basis-full text-sm text-primary-accent">
            <span className="sr-only">いまは</span>
            {current.name}
          </span>
        )}
      </summary>
      <div className="flex flex-col gap-2 px-3 pb-3">
        <div
          role="list"
          className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2"
        >
          {selected && (
            <div role="listitem" className="flex">
              <FilterLink {...hrefOf()} className={`${box} ${PRESS_CLASS}`}>
                <span>すべて</span>
              </FilterLink>
            </div>
          )}
          {options.map(({ value, label }) => {
            const count = counts[facetKey].get(value) ?? 0;
            const active = value === selected;
            const text = (
              <>
                <span>{label}</span>
                <span className="text-sm font-medium">
                  {`${count.toLocaleString()}件`}
                </span>
              </>
            );
            return (
              <div role="listitem" key={value} className="flex">
                {count === 0 && !active ? (
                  <span
                    className={`${box} border border-dashed border-mirai-border text-mirai-text-secondary`}
                  >
                    {text}
                  </span>
                ) : (
                  <FilterLink
                    {...hrefOf(value)}
                    current={active}
                    className={`${box} ${
                      active ? PRESS_SELECTED_CLASS : PRESS_CLASS
                    }`}
                  >
                    {text}
                  </FilterLink>
                )}
              </div>
            );
          })}
        </div>
        {note && (
          <p className="text-sm text-mirai-text">
            <Phrased text={note} />
          </p>
        )}
      </div>
    </details>
  );
}
