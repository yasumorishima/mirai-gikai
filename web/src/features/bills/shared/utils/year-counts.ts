import { eraYear } from "./ward-years";

export type YearCount = {
  /** 西暦 */
  year: number;
  count: number;
};

/** 載せている議案の最初の年。5 月に始まった第2回定例会からなので、1 年分より少ない */
const FIRST_YEAR = 2019;

/**
 * 年ごとの数（古い年が先）。間の年と、range の中で 1 件も無い年は 0 件で入れる。
 *
 * @param years 議案 1 件ごとの年
 * @param range 棒を並べる最初の年と最後の年（ほかのテーマ・区と同じ幅で比べられるように）
 */
export function countYears(
  years: readonly number[],
  range: readonly number[]
): YearCount[] {
  const all = [...years, ...range];
  if (all.length === 0) return [];
  const first = Math.min(...all);
  const counts = new Map<number, number>();
  for (const year of years) counts.set(year, (counts.get(year) ?? 0) + 1);
  return Array.from({ length: Math.max(...all) - first + 1 }, (_, i) => ({
    year: first + i,
    count: counts.get(first + i) ?? 0,
  }));
}

/** 閉じた欄に出す一言。いちばん多い年（同じ数の年が 2 つ以上あれば、言い切れないので空） */
export function mostYearNote(years: readonly YearCount[]): string {
  const max = Math.max(0, ...years.map((y) => y.count));
  const most = years.filter((y) => y.count === max);
  return max > 0 && most.length === 1
    ? `いちばん多いのは${eraYear(most[0].year)}の${max.toLocaleString()}件`
    : "";
}

/** URL の year。議案のある年だけを受け付ける */
export const findYear = (
  years: readonly YearCount[],
  value: string | undefined
): number | undefined =>
  years.find((y) => y.count > 0 && String(y.year) === value)?.year;

/** 棒の高さ（いちばん多い年を 100 とした割合）。1 件でもあれば、見えるように 3 より低くしない */
export function yearBarHeight(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.max((count / max) * 100, 3);
}

/** 1 年分より少ない年の断り書き（最初の年と、まだ終わっていない今年）。無ければ空 */
export function partialYearNote(
  years: readonly YearCount[],
  thisYear: number
): string {
  const has = (year: number) => years.some((y) => y.year === year);
  return [
    has(FIRST_YEAR) && `${eraYear(FIRST_YEAR)}は5月の定例会からの数です。`,
    has(thisYear) && `${eraYear(thisYear)}は、これまでに要約ができた分です。`,
  ]
    .filter(Boolean)
    .join("");
}
