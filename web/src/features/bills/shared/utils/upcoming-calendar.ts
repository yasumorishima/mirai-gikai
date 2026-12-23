import { formatEraYear } from "./bill-start-dates";
import type { UpcomingChangeMonth } from "./upcoming-changes";

export type CalendarMonth = {
  /** YYYY-MM（一覧の月の見出しの id に使う） */
  key: string;
  /** 1〜12 */
  month: number;
  /** その月に始まるもの 1 件ずつの、採決の前かどうか */
  marks: { beforeVote: boolean }[];
};

export type CalendarYear =
  | { kind: "year"; label: string; total: number; months: CalendarMonth[] }
  /** 始まるものが 1 件も無い年（続いていれば 1 つにまとめる） */
  | { kind: "empty"; label: string };

const eraYear = (year: number) => formatEraYear(`${year}-12-31`, year);

/**
 * 「これから変わること」を、年ごとの 12 か月のます目にする。
 * 始まる月が 1 つだけの年は、その月だけを出す（空のますばかりで長くならないように）。
 * 今年は、過ぎた月を出さない（始まるものが無かった月に見えてしまうため）。
 */
export function buildUpcomingCalendar(
  months: UpcomingChangeMonth[],
  today: string
): CalendarYear[] {
  const byKey = new Map(months.map((m) => [m.key, m]));
  const years = [...new Set(months.map((m) => Number(m.key.slice(0, 4))))];
  const thisMonth = today.slice(0, 7);
  const result: CalendarYear[] = [];
  for (const [i, year] of years.entries()) {
    const previous = years[i - 1];
    if (previous !== undefined && year - previous > 1) {
      const [from, to] = [eraYear(previous + 1), eraYear(year - 1)];
      result.push({
        kind: "empty",
        label: from === to ? from : `${from}〜${to}`,
      });
    }
    const cells = Array.from({ length: 12 }, (_, m) => {
      const key = `${year}-${String(m + 1).padStart(2, "0")}`;
      const items = byKey.get(key)?.days.flatMap((d) => d.items) ?? [];
      return {
        key,
        month: m + 1,
        marks: items.map(({ beforeVote }) => ({ beforeVote })),
      };
    }).filter(({ key }) => key >= thisMonth);
    const filled = cells.filter((c) => c.marks.length > 0);
    result.push({
      kind: "year",
      label: eraYear(year),
      total: cells.reduce((sum, c) => sum + c.marks.length, 0),
      months: filled.length === 1 ? filled : cells,
    });
  }
  return result;
}
