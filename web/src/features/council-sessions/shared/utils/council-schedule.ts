import { type SessionStatus, sessionStatus } from "./session-period";

/** data/yokohama/schedule.json の upcoming（市会「定例会・委員会の予定」の本会議） */
export type UpcomingPlenary = {
  date: string;
  time: string | null;
  label: string;
};

export type UpcomingSession = {
  slug: string;
  name: string;
  plenaries: UpcomingPlenary[];
};

export type DayState = "past" | "today" | "future";

export type ScheduleDay = {
  date: string;
  /** 「12月15日（火）」 */
  dateLabel: string;
  state: DayState;
  items: { time: string | null; label: string }[];
};

export type ScheduleSessionView = {
  slug: string;
  name: string;
  start: string;
  end: string;
  /** 本会議が1日しか載っていない（会期の終わりがまだ分からない） */
  periodUnknown: boolean;
  status: SessionStatus;
  days: ScheduleDay[];
};

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 「2026-12-15」→「12月15日（火）」（タイムゾーンに左右されないよう UTC で曜日を出す） */
export function formatDayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}月${d}日（${weekday}）`;
}

/**
 * 本会議の予定を、会期ごと・日ごとにまとめる。
 * 終わった会期（最後の本会議の日を過ぎた回）は出さない。
 */
export function buildScheduleView(
  sessions: UpcomingSession[],
  today: string
): ScheduleSessionView[] {
  const out: ScheduleSessionView[] = [];
  for (const s of sessions) {
    if (s.plenaries.length === 0) continue;
    const byDate = new Map<string, ScheduleDay>();
    for (const p of [...s.plenaries].sort((a, b) =>
      a.date.localeCompare(b.date)
    )) {
      let day = byDate.get(p.date);
      if (!day) {
        day = {
          date: p.date,
          dateLabel: formatDayLabel(p.date),
          state:
            p.date < today ? "past" : p.date === today ? "today" : "future",
          items: [],
        };
        byDate.set(p.date, day);
      }
      day.items.push({ time: p.time, label: p.label });
    }
    const days = [...byDate.values()];
    const start = days[0].date;
    const end = days[days.length - 1].date;
    const status = sessionStatus(start, end, today);
    if (status === "closed") continue;
    out.push({
      slug: s.slug,
      name: s.name,
      start,
      end,
      periodUnknown: days.length === 1,
      status,
      days,
    });
  }
  return out;
}
