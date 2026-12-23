import type { BillStatusEnum } from "../types";
import type { BillStart } from "../types/bill-start";
import {
  formatStartDay,
  formatStartMonth,
  isBeforeVote,
} from "./bill-start-dates";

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

/** 今日から後に始まる日がある議案の id（議案の行を読む前に絞るため） */
export function upcomingBillIds(
  starts: Record<string, BillStart[]>,
  today: string
): string[] {
  return Object.entries(starts)
    .filter(([, list]) => list.some((s) => s.date >= today))
    .map(([id]) => id);
}

/**
 * 「これから変わること」の一覧。今日から後に始まる日を、月・日ごとにまとめて日付の順で並べる（同じ日は題の順）。
 * 否決・撤回・取り下げ（rejected）の議案と、公開していない（bills に無い）議案は出さない。
 * 1 つの議案に日が何個かあれば、それぞれの日に出す。
 */
export function buildUpcomingChanges(
  starts: Record<string, BillStart[]>,
  bills: {
    id: string;
    status: BillStatusEnum;
    title: string;
    themes: string[];
  }[],
  today: string
): UpcomingChangeMonth[] {
  const items: UpcomingChangeItem[] = [];
  for (const bill of bills) {
    if (bill.status === "rejected") continue;
    for (const start of starts[bill.id] ?? []) {
      if (start.date < today) continue;
      items.push({
        billId: bill.id,
        date: start.date,
        title: bill.title,
        what: start.what ?? null,
        beforeVote: isBeforeVote(bill.status),
        themes: bill.themes,
      });
    }
  }
  items.sort(
    (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)
  );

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
