import { ChevronDown, X } from "lucide-react";
import type { ReactNode } from "react";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { FilterLink } from "../../client/components/filter-link";
import { ThemeLabel } from "../../client/components/theme-chip-list";
import {
  activeConditions,
  type BillFilters,
  type FacetCounts,
  type FacetKey,
  RESULT_FILTERS,
} from "../../shared/utils/bill-filters";
import {
  findSearchKind,
  SEARCH_KINDS,
  type SearchKindInfo,
} from "../../shared/utils/search-kinds";
import {
  partialYearNote,
  type YearCount,
} from "../../shared/utils/year-counts";
import { hasYearChoice, thisYear, YearBars } from "./year-bars";

/** 大見出しの横の件数の文字（条件を変えたあと、キーボードの位置を移す） */
export const COUNT_ID = "bill-filters-count";

type Option = { value: string; label: ReactNode };

/**
 * 探した議案を、年・結果・テーマ・種類・区で絞る欄。どれも組み合わせられる。
 *
 * ボタンの件数は、いまの条件に足したときに出る数。0 件になる物は押せない形にする。
 * 結果がすぐ見えるように、年・結果・テーマ・種類・区はボタンだけを並べ、押したら開く。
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
      aria-labelledby="bill-filters-heading"
      className="flex flex-col gap-2 print:hidden"
    >
      <h2 id="bill-filters-heading" className="text-sm font-bold">
        しぼる
      </h2>

      {/* 条件が 1 つだけのときは大見出しで分かるので、外す札は 2 つ以上のときに出す */}
      {conditions.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {conditions.map(({ key, label, without }) => (
            <FilterLink
              key={key}
              href={routes.searchFiltered(without)}
              className={`inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full py-1.5 pr-3 pl-4 text-sm font-bold ${PRESS_SELECTED_CLASS}`}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {label}
                <span className="sr-only">を外す</span>
              </span>
              <X className="size-5 shrink-0" aria-hidden="true" />
            </FilterLink>
          ))}
          <FilterLink
            href={routes.search()}
            className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-primary-accent underline underline-offset-4"
          >
            <span>全部外す</span>
          </FilterLink>
        </div>
      )}

      {/* ボタンを 1〜2 段に並べる。開いた物は、ボタンの並びの下に横いっぱいに広げる（.chip-fold） */}
      <div className="flex flex-wrap items-start gap-1 md:gap-2">
        {(hasYearChoice(years) || filters.year !== undefined) && (
          <FacetFold heading="年" selected={filters.year !== undefined}>
            <YearBars
              years={years}
              current={filters.year}
              hrefOf={(year) => routes.searchFiltered({ ...filters, year })}
              short
            />
            {filters.year !== undefined && (
              <FilterLink
                href={routes.searchFiltered({ ...filters, year: undefined })}
                className={`flex min-h-11 items-center self-start rounded-full px-4 text-sm font-bold ${PRESS_CLASS}`}
              >
                <span>すべての年</span>
              </FilterLink>
            )}
            {yearNote && (
              <p className="text-xs text-mirai-text-secondary">
                <Phrased text={yearNote} />
              </p>
            )}
          </FacetFold>
        )}
        <Facet
          {...facet}
          facetKey="result"
          heading="結果"
          options={RESULT_FILTERS.map(({ key, label }) => ({
            value: key,
            label,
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
          heading="テーマ"
          options={themes.map(({ id, label }) => ({
            value: id,
            label: <ThemeLabel label={label} />,
          }))}
          note="1つの議案に、テーマが2つ以上付いていることがあります。"
        />
        {/* 1 段に入らない幅では、ここで折る（「区」だけが下に落ちないように） */}
        <span
          aria-hidden="true"
          className="hidden h-0 basis-full max-[359px]:block large-font:max-[409px]:block"
        />
        <Facet
          {...facet}
          facetKey="kind"
          heading="種類"
          options={SEARCH_KINDS.filter((k) => k.kind !== "split").map(
            ({ kind, label }) => ({ value: kind, label })
          )}
        />
        <Facet
          {...facet}
          facetKey="ward"
          heading="区"
          options={wards.map((ward) => ({
            value: ward,
            label: ward,
          }))}
          note="要約に場所（施設・工事・道路など）の区が書かれた議案だけです。市の全体にかかる議案は入っていません。"
        />
      </div>
    </section>
  );
}

/** 「年 ▾」のようなボタン。押すと選ぶ物が下に開き、ほかの欄は閉じる */
function FacetFold({
  heading,
  selected,
  children,
}: {
  heading: string;
  /** この条件でもう絞っているか */
  selected: boolean;
  children: ReactNode;
}) {
  return (
    <details name="bill-filter" className="chip-fold">
      <summary
        className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-0.5 rounded-full px-2 py-1.5 text-sm font-bold md:gap-1 md:px-4 [&::-webkit-details-marker]:hidden ${
          selected ? PRESS_SELECTED_CLASS : PRESS_CLASS
        }`}
      >
        <span>
          {heading}
          <span className="sr-only">
            {selected ? "でしぼっています。変える" : "でしぼる"}
          </span>
        </span>
        <ChevronDown aria-hidden className="fold-mark-arrow size-4 shrink-0" />
      </summary>
      <div className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-3">
        {children}
      </div>
    </details>
  );
}

/** 1 つの条件を選ぶ欄 */
function Facet({
  filters,
  counts,
  facetKey,
  heading,
  options,
  note,
}: {
  filters: BillFilters;
  counts: FacetCounts;
  facetKey: Exclude<FacetKey, "year">;
  heading: string;
  options: readonly Option[];
  note?: string;
}) {
  const selected = filters[facetKey];
  const box =
    "flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug";
  const hrefOf = (value?: string) =>
    routes.searchFiltered({ ...filters, [facetKey]: value });
  return (
    <FacetFold heading={heading} selected={selected !== undefined}>
      <div
        role="list"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] gap-2"
      >
        {selected && (
          <div role="listitem" className="flex">
            <FilterLink href={hrefOf()} className={`${box} ${PRESS_CLASS}`}>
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
                  href={hrefOf(value)}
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
    </FacetFold>
  );
}
