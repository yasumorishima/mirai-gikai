import type { BillStatusEnum } from "../types";
import type { BillStart } from "../types/bill-start";

const REIWA_START = "2019-05-01";

/** 「2027-04-01」, 2027 →「令和9年（2027年）」。和暦だけだと西暦の年が分からない人がいるので、西暦を添える */
export function formatEraYear(date: string, year: number): string {
  const era =
    date >= REIWA_START
      ? `令和${year - 2018 === 1 ? "元" : year - 2018}年`
      : `平成${year - 1988 === 1 ? "元" : year - 1988}年`;
  return `${era}（${year}年）`;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** 「2027-04-01」→「令和9年（2027年）4月1日」 */
export function formatStartDate(date: string): string {
  const match = DATE_PATTERN.exec(date);
  if (!match) return date;
  const [, y, m, d] = match;
  return `${formatEraYear(date, Number(y))}${Number(m)}月${Number(d)}日`;
}

/** 「2027-04-01」→「令和9年（2027年）4月」（一覧の月の見出し） */
export function formatStartMonth(date: string): string {
  const match = DATE_PATTERN.exec(date);
  if (!match) return date;
  const [, y, m] = match;
  return `${formatEraYear(date, Number(y))}${Number(m)}月`;
}

/** 「2027-04-01」→「4月1日」（月の見出しの下に並べるとき） */
export function formatStartDay(date: string): string {
  const match = DATE_PATTERN.exec(date);
  if (!match) return date;
  const [, , m, d] = match;
  return `${Number(m)}月${Number(d)}日`;
}

/** 一行の文：「令和9年（2027年）4月1日から：占用料」 */
export function formatStartLine(start: BillStart): string {
  const when = `${formatStartDate(start.date)}から`;
  return start.what ? `${when}：${start.what}` : when;
}

/** まだ結果が出ていない（採決の前の）議案か */
export function isBeforeVote(status: BillStatusEnum): boolean {
  return (
    status === "preparing" ||
    status === "submitted" ||
    status === "in_committee" ||
    status === "plenary_session"
  );
}

export type StartDatesView = {
  lines: string[];
  /** まだ結果が出ていない議案に添える一言（結果が出たものは null） */
  note: string | null;
};

/**
 * 議案ページに出す「いつから」。
 * 否決・撤回・取り下げ（status が rejected）は始まらないので出さない。
 * まだ結果が出ていない議案は、可決されたときの予定だと添える。
 */
export function buildStartDatesView(
  starts: BillStart[],
  status: BillStatusEnum
): StartDatesView | null {
  if (starts.length === 0 || status === "rejected") return null;
  return {
    lines: starts.map(formatStartLine),
    note: isBeforeVote(status)
      ? "まだ採決の前です。可決されたときの予定です。"
      : null,
  };
}

/** これより多いときは初めの SHOWN_WHEN_FOLDED 行だけ出し、残りは畳む */
const MAX_SHOWN = 3;
const SHOWN_WHEN_FOLDED = 2;

export function splitShownStartLines(lines: string[]): {
  shown: string[];
  folded: string[];
} {
  if (lines.length <= MAX_SHOWN) return { shown: lines, folded: [] };
  return {
    shown: lines.slice(0, SHOWN_WHEN_FOLDED),
    folded: lines.slice(SHOWN_WHEN_FOLDED),
  };
}
