import type { BillStatusEnum } from "../types";
import type { BillStart } from "../types/bill-start";
import {
  formatStartDay,
  formatStartMonth,
  isBeforeVote,
} from "./bill-start-dates";
import { splitThemeLabel } from "./theme-label";

export type UpcomingChangeItem = {
  billId: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** 議案の一部だけがその日から始まるときの、その部分 */
  what: string | null;
  /** 採決の前（可決されたときの予定） */
  beforeVote: boolean;
  /** テーマの名前（data の言葉のまま。末尾に絵文字が付く） */
  themes: string[];
};

export type UpcomingChangeDay = {
  /** YYYY-MM-DD */
  date: string;
  /** 「4月1日」 */
  label: string;
  items: UpcomingChangeItem[];
};

export type UpcomingChangeMonth = {
  /** YYYY-MM */
  key: string;
  /** 「令和9年（2027年）4月」 */
  label: string;
  days: UpcomingChangeDay[];
};

type ChangeBill = {
  id: string;
  status: BillStatusEnum;
  title: string;
  themes: string[];
};

/** 「2026-12-24」→「2025-12-24」（2 月 29 日は、その日が無い年は 3 月 1 日） */
export function oneYearBefore(today: string): string {
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y - 1, m - 1, d)).toISOString().slice(0, 10);
}

/** 1 年前の今日から後に始まる日がある議案の id（議案の行を読む前に絞るため） */
export function changeBillIds(
  starts: Record<string, BillStart[]>,
  today: string
): string[] {
  const from = oneYearBefore(today);
  return Object.entries(starts)
    .filter(([, list]) => list.some((s) => s.date >= from))
    .map(([id]) => id);
}

/**
 * 「これから変わること」の一覧。今日から後に始まる日を、月・日ごとにまとめて日付の順で並べる（同じ日は題の順）。
 * 否決・撤回・取り下げ（rejected）の議案と、公開していない（bills に無い）議案は出さない。
 * 1 つの議案に日が何個かあれば、それぞれの日に出す。
 */
export function buildUpcomingChanges(
  starts: Record<string, BillStart[]>,
  bills: ChangeBill[],
  today: string
): UpcomingChangeMonth[] {
  return groupByMonth(
    collectItems(starts, bills, (item) => item.date >= today)
  );
}

/**
 * 「この1年に変わったこと」の一覧。昨日までの 1 年に始まったものを、新しい月・新しい日から並べる。
 * まだ採決の前の議案は、始まったとは言えないので出さない。
 * あとから決まって、前の日にさかのぼって当てはめるもの（要約の starts: に「さかのぼって」と書く）も、
 * その日に始まったわけではないので出さない。
 */
export function buildRecentChanges(
  starts: Record<string, BillStart[]>,
  bills: ChangeBill[],
  today: string
): UpcomingChangeMonth[] {
  const from = oneYearBefore(today);
  return groupByMonth(
    collectItems(
      starts,
      bills,
      (item) =>
        item.date >= from &&
        item.date < today &&
        !item.beforeVote &&
        !item.what?.includes("さかのぼ")
    )
  )
    .map((month) => ({ ...month, days: month.days.toReversed() }))
    .reverse();
}

/** 月・日の一覧に並ぶ数 */
export function countChanges(month: UpcomingChangeMonth): number {
  return month.days.reduce((sum, day) => sum + day.items.length, 0);
}

/** 畳んだ月に出す一言。「12件　予算・税・料金、環境・ごみ・公園など」（多いテーマから 2 つまで） */
export function describeMonth(month: UpcomingChangeMonth): string {
  const counts = new Map<string, number>();
  for (const item of month.days.flatMap((day) => day.items)) {
    for (const theme of item.themes) {
      const { text } = splitThemeLabel(theme);
      counts.set(text, (counts.get(text) ?? 0) + 1);
    }
  }
  // 数が同じなら、先に出てきたものから（sort は並びを保つ）
  const names = [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  const total = `${countChanges(month)}件`;
  if (names.length === 0) return total;
  return `${total}　${names.slice(0, 2).join("、")}${names.length > 2 ? "など" : ""}`;
}

function collectItems(
  starts: Record<string, BillStart[]>,
  bills: ChangeBill[],
  isShown: (item: UpcomingChangeItem) => boolean
): UpcomingChangeItem[] {
  const items: UpcomingChangeItem[] = [];
  for (const bill of bills) {
    if (bill.status === "rejected") continue;
    for (const start of starts[bill.id] ?? []) {
      const item = {
        billId: bill.id,
        date: start.date,
        title: bill.title,
        what: start.what ?? null,
        beforeVote: isBeforeVote(bill.status),
        themes: bill.themes,
      };
      if (isShown(item)) items.push(item);
    }
  }
  return items.sort(
    (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)
  );
}

/** 日付の順に並んだものを、月・日ごとにまとめる */
function groupByMonth(items: UpcomingChangeItem[]): UpcomingChangeMonth[] {
  const months: UpcomingChangeMonth[] = [];
  for (const item of items) {
    const key = item.date.slice(0, 7);
    let month = months.at(-1);
    if (month?.key !== key) {
      month = { key, label: formatStartMonth(item.date), days: [] };
      months.push(month);
    }
    let day = month.days.at(-1);
    if (day?.date !== item.date) {
      day = { date: item.date, label: formatStartDay(item.date), items: [] };
      month.days.push(day);
    }
    day.items.push(item);
  }
  return months;
}
