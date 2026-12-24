import {
  daysUntilEnd,
  type SessionStatus,
  sessionStatus,
} from "./session-period";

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

/** 定例会の slug の形（r08-4・臨時会は r02-r1） */
const SESSION_SLUG_PATTERN = /^r\d{2}-(r?\d)$/;

/**
 * 日程のページに ?session= で来た回のうち、市の予定に無いので DB から会期だけを読む回。
 * URL から来る値なので、slug の形をしたものだけを返す（それ以外は問い合わせない）。
 */
export function slugToLookUp(
  focusSlug: string | undefined,
  shown: { slug: string }[]
): string | null {
  if (!focusSlug || !SESSION_SLUG_PATTERN.test(focusSlug)) return null;
  return shown.some((s) => s.slug === focusSlug) ? null : focusSlug;
}

export type NextPlenary = { dateLabel: string; daysLeft: number };

/** 今日か、今日より後で、いちばん近い本会議の日（無ければ null） */
export function findNextPlenary(
  sessions: ScheduleSessionView[],
  today: string
): NextPlenary | null {
  const next = sessions
    .flatMap((s) => s.days)
    .filter((d) => d.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return null;
  return {
    dateLabel: next.dateLabel,
    daysLeft: daysUntilEnd(next.date, today) ?? 0,
  };
}

/** 市の予定で、今日が会期の中にある回（無ければ null） */
export function findOpenSession(
  sessions: ScheduleSessionView[]
): ScheduleSessionView | null {
  return sessions.find((s) => s.status === "open") ?? null;
}

/** 並び：開会中 → これから → 終わった回（日程を見に来た人が知りたいのは、今と次の回） */
const STATUS_ORDER: Record<SessionStatus, number> = {
  open: 0,
  upcoming: 1,
  closed: 2,
};

/**
 * 本会議の予定を、会期ごと・日ごとにまとめる。
 * 終わった会期（最後の本会議の日を過ぎた回）も、市のページに載っている間は「終わりました」として最後に出す
 * （トップの「◯◯定例会の議案」から日程を見に来た人が、その回の日付を確かめられるように）。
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
  // 同じ状態の中では市のページの順のまま（sort は安定）
  return out.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}
