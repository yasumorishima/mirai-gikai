import type { BillStatusEnum } from "../types";
import {
  DROPPED_LABEL,
  getResultLabel,
  WITHDRAWN_LABEL,
} from "./bill-result-label";
import type { SearchKind, SearchKindInfo } from "./search-kinds";
import { splitThemeLabel } from "./theme-label";
import { eraYear } from "./ward-years";

/** 「結果」で絞るときのまとまり。split（賛否が分かれた）は、ほかのまとまりと重なる */
export type BillResultFilter =
  | "approved"
  | "rejected"
  | "split"
  | "other"
  | "pending";

/** ボタンの並びの順 */
export const RESULT_FILTERS: readonly {
  key: BillResultFilter;
  label: string;
}[] = [
  { key: "approved", label: "可決・採択など" },
  { key: "rejected", label: "否決・不採択など" },
  { key: "split", label: "賛否が分かれた" },
  { key: "other", label: "了承・撤回など" },
  { key: "pending", label: "結果待ち" },
];

/** 絞る条件。住所（/search?…）の ? の名前と同じ */
export type BillFilters = {
  /** 探す言葉 */
  q?: string;
  /** テーマの id */
  tag?: string;
  ward?: string;
  kind?: Exclude<SearchKind, "split">;
  result?: BillResultFilter;
  /** 西暦 */
  year?: number;
};

/** 言葉のほかの、選んで絞る条件 */
export type FacetKey = Exclude<keyof BillFilters, "q">;

const FACET_KEYS: readonly FacetKey[] = [
  "tag",
  "ward",
  "kind",
  "result",
  "year",
];

/** 絞るのに使う、議案ごとの事実 */
export type FacetBill = {
  id: string;
  year: number | null;
  tags: readonly string[];
  wards: readonly string[];
  kind: string | null;
  results: readonly BillResultFilter[];
};

/** 議案の状態から、「結果」のまとまり（賛否が分かれたものは split も入れる） */
export function resultFiltersOf(
  bill: ResultFacts,
  isSplit: boolean
): BillResultFilter[] {
  return [resultGroupOf(bill), ...(isSplit ? (["split"] as const) : [])];
}

type ResultFacts = {
  status: BillStatusEnum;
  status_note?: string | null;
  bill_number?: string | null;
};

/**
 * 結果のまとまり。請願の採択・趣旨採択は、不採択と対になるように可決の側に入れる。
 * 撤回・取り下げは採決をしていないので、データベースでは rejected でも、否決・不採択とは分ける
 */
export function resultGroupOf({
  status,
  status_note = null,
  bill_number = null,
}: ResultFacts): Exclude<BillResultFilter, "split"> {
  const word = getResultLabel({ status, status_note, bill_number });
  if (word === WITHDRAWN_LABEL || word === DROPPED_LABEL) return "other";
  switch (status) {
    case "preparing":
    case "submitted":
    case "in_committee":
    case "plenary_session":
      return "pending";
    case "approved":
    case "adopted":
    case "partially_adopted":
      return "approved";
    case "rejected":
      return "rejected";
    default:
      return "other";
  }
}

/** その議案の、その条件の値（1 つの議案に 2 つ以上あることも、無いこともある） */
function valuesOf(bill: FacetBill, key: FacetKey): readonly string[] {
  switch (key) {
    case "tag":
      return bill.tags;
    case "ward":
      return bill.wards;
    case "kind":
      return bill.kind ? [bill.kind] : [];
    case "result":
      return bill.results;
    case "year":
      return bill.year ? [String(bill.year)] : [];
  }
}

const matches = (bill: FacetBill, filters: BillFilters, except?: FacetKey) =>
  FACET_KEYS.every(
    (key) =>
      key === except ||
      filters[key] === undefined ||
      valuesOf(bill, key).includes(String(filters[key]))
  );

/** 条件の全部に合う議案（並びは元のまま。言葉では絞らない） */
export const filterBills = <T extends FacetBill>(
  bills: readonly T[],
  filters: BillFilters
): T[] => bills.filter((bill) => matches(bill, filters));

export type FacetCounts = Record<FacetKey, ReadonlyMap<string, number>>;

/**
 * ボタンごとの件数＝そのボタンを押したときに出る数。
 * 同じ欄でいま選んでいる物は外して数える（選び直せるように）。
 */
export function countFacets(
  bills: readonly FacetBill[],
  filters: BillFilters
): FacetCounts {
  const count = (key: FacetKey) => {
    const counts = new Map<string, number>();
    for (const bill of bills) {
      if (!matches(bill, filters, key)) continue;
      for (const value of valuesOf(bill, key)) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }
    return counts;
  };
  return {
    tag: count("tag"),
    ward: count("ward"),
    kind: count("kind"),
    result: count("result"),
    year: count("year"),
  };
}

/** 付いている条件の数 */
export const countFilters = (filters: BillFilters): number =>
  Object.values(filters).filter((v) => v !== undefined && v !== "").length;

/** 検索エンジンに載せるか。条件 1 つか、それを年で絞ったものだけ（組み合わせは数が多く、中身も重なる） */
export const isIndexable = (filters: BillFilters): boolean =>
  !filters.q && countFilters({ ...filters, year: undefined }) <= 1;

type Named = { theme?: { label: string }; kind?: SearchKindInfo };

const resultLabel = (key: BillResultFilter) =>
  RESULT_FILTERS.find((r) => r.key === key)?.label ?? "";

/** 「テーマ「交通」の議案（令和7年）」のような大見出し。条件が無ければ空 */
export function filterHeading(
  { q, ward, result, year }: BillFilters,
  { theme, kind }: Named
): string {
  const about = [
    q && `「${q}」`,
    ward,
    theme && `テーマ「${splitThemeLabel(theme.label).text}」`,
  ].filter(Boolean);
  const split = result === "split";
  if (about.length === 0 && !kind && !result) {
    return year ? `${eraYear(year)}の議案` : "";
  }
  const noun = kind?.heading ?? (split ? "賛否が分かれた議案" : "議案");
  const notes = [
    year && eraYear(year),
    result && (kind || !split) && resultLabel(result),
  ].filter(Boolean);
  return `${about.length > 0 ? `${about.join("・")}の` : ""}${noun}${
    notes.length > 0 ? `（${notes.join("・")}）` : ""
  }`;
}

/** いま付いている条件（押すと外せる札）。without は、それを外した条件 */
export function activeConditions(
  filters: BillFilters,
  { theme, kind }: Named
): { key: keyof BillFilters; label: string; without: BillFilters }[] {
  const { q, ward, result, year } = filters;
  const labels: [keyof BillFilters, string | undefined][] = [
    ["q", q && `「${q}」`],
    ["year", year ? eraYear(year) : undefined],
    ["result", result && resultLabel(result)],
    ["tag", theme && splitThemeLabel(theme.label).text],
    ["kind", kind?.label],
    ["ward", ward],
  ];
  return labels.flatMap(([key, label]) =>
    label ? [{ key, label, without: { ...filters, [key]: undefined } }] : []
  );
}
