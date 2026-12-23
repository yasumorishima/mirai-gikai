import type { BillWards } from "./bill-wards";
import { countBillsByWard } from "./bill-wards";

/** 議案の id → 出された定例会の年（西暦） */
export type BillYears = Readonly<Record<string, number>>;

export type WardYear = {
  /** 西暦 */
  year: number;
  /** 区の名前 → その年の議案の数（0 件の区も入れる） */
  counts: Record<string, number>;
};

/** 「2026」→「令和8年」。令和より前の年は西暦のまま */
export function eraYear(year: number): string {
  if (year < 2019) return `${year}年`;
  return `令和${year === 2019 ? "元" : year - 2018}年`;
}

/** その年の議案だけを残す（年の分からない議案は外れる） */
export function billWardsInYear(
  billWards: BillWards,
  billYears: BillYears,
  year: number
): BillWards {
  return Object.fromEntries(
    Object.entries(billWards).filter(([id]) => billYears[id] === year)
  );
}

/** 年ごとの、区ごとの議案の数（新しい年が先） */
export function countWardsByYear(
  billWards: BillWards,
  billYears: BillYears,
  wards: readonly string[]
): WardYear[] {
  const years = new Set(
    Object.keys(billWards).flatMap((id) => billYears[id] ?? [])
  );
  return [...years]
    .sort((a, b) => b - a)
    .map((year) => ({
      year,
      counts: Object.fromEntries(
        countBillsByWard(
          billWardsInYear(billWards, billYears, year),
          wards
        ).map(({ ward, count }) => [ward, count])
      ),
    }));
}

/** URL の year。議案のある年だけを受け付ける */
export const findYear = (
  years: readonly WardYear[],
  value: string | undefined
): number | undefined => years.find((y) => String(y.year) === value)?.year;

/** 議案の id → 定例会が始まった年。定例会の分からない議案は入れない */
export function billYearsOf(
  bills: readonly { id: string; council_session_id: string | null }[],
  sessions: readonly { id: string; start_date: string }[]
): BillYears {
  const yearBySession = new Map(
    sessions.map((s) => [s.id, Number(s.start_date.slice(0, 4))])
  );
  return Object.fromEntries(
    bills.flatMap((b) => {
      const year = yearBySession.get(b.council_session_id ?? "");
      return year === undefined ? [] : [[b.id, year]];
    })
  );
}
