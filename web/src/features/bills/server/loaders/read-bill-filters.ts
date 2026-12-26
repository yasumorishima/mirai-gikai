import "server-only";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import {
  type BillFilters,
  RESULT_FILTERS,
} from "../../shared/utils/bill-filters";
import { findWard } from "../../shared/utils/bill-wards";
import { findSearchKind } from "../../shared/utils/search-kinds";
import { normalizeSearchQuery } from "../../shared/utils/search-query";
import { FIRST_YEAR } from "../../shared/utils/year-counts";
import { getWards } from "./get-bill-wards";
import { getThemeChips } from "./get-theme-chips";

type Value = string | string[] | undefined;
export type SearchParams = Partial<
  Record<
    "q" | "tag" | "theme" | "ward" | "kind" | "result" | "year" | "page",
    Value
  >
>;

const first = (value: Value) => (Array.isArray(value) ? value[0] : value);

/**
 * 探すページの住所から、条件を読む。ボタンに出ているものだけを受け付ける
 * （知らないものは無かったことにし、DB に問い合わせない）。
 */
export async function readBillFilters(params: SearchParams) {
  const themes = await getThemeChips();
  // theme は、区や種類の議案をテーマで絞っていたときの、前の住所の名前
  const theme = themes.find(
    (t) => t.id === (first(params.tag) ?? first(params.theme))
  );
  const askedKind = findSearchKind(first(params.kind));
  // 「賛否が分かれた議案」は、種類で探すボタンにもあるが、結果の 1 つとして扱う（条例などと組み合わせられる）
  const kind = askedKind?.kind === "split" ? undefined : askedKind;
  const result =
    askedKind?.kind === "split"
      ? "split"
      : RESULT_FILTERS.find((r) => r.key === first(params.result))?.key;
  const year = Number(first(params.year));
  const thisYear = Number(todayInJapan().slice(0, 4));
  const filters: BillFilters = {
    q: normalizeSearchQuery(first(params.q)) || undefined,
    tag: theme?.id,
    ward: findWard(getWards(), first(params.ward)),
    kind: kind?.kind as BillFilters["kind"],
    result,
    // 載せている議案の年（令和元年から今年まで）だけ
    year:
      Number.isInteger(year) && FIRST_YEAR <= year && year <= thisYear
        ? year
        : undefined,
  };
  return { filters, theme, kind, themes };
}
