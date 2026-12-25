import { countYears, type YearCount } from "./year-counts";

export type ThemeTrend = {
  id: string;
  label: string;
  total: number;
  years: YearCount[];
};

type ThemeBill = {
  id: string;
  council_session_id: string | null;
  tags: readonly { id: string }[];
};

/**
 * テーマごとの、年ごとの議案の数（テーマの並びは tags の順）。
 * どのテーマも同じ年の幅で並べる。議案の無いテーマは出さない。
 */
export function buildThemeTrends(
  bills: readonly ThemeBill[],
  tags: readonly { id: string; label: string }[],
  yearOf: Readonly<Record<string, number>>
): ThemeTrend[] {
  const range = bills.flatMap((b) => yearOf[b.id] ?? []);
  return tags.flatMap(({ id, label }) => {
    const years = bills
      .filter((b) => b.tags.some((tag) => tag.id === id))
      .flatMap((b) => yearOf[b.id] ?? []);
    if (years.length === 0) return [];
    // range は、棒を並べる年の幅を決めるためだけに使う
    return { id, label, total: years.length, years: countYears(years, range) };
  });
}
