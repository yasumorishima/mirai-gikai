/**
 * 会期（初日・最終日）の書き方。日付は DB の date 型のまま（YYYY-MM-DD）受け取り、
 * タイムゾーンに左右されないよう文字列のまま年・月・日に分けて扱う。
 */

export type SessionStatus = "upcoming" | "open" | "closed";

type Ymd = { y: number; m: number; d: number };

function parseYmd(date: string): Ymd {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

/** 日本時間の今日（YYYY-MM-DD） */
export function todayInJapan(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts;
}

/** 「2026年10月29日〜12月15日」（同じ年なら終わりの年は書かない） */
export function formatSessionPeriod(start: string, end: string | null): string {
  const s = parseYmd(start);
  const head = `${s.y}年${s.m}月${s.d}日`;
  if (!end) return `${head}から`;
  const e = parseYmd(end);
  if (e.y === s.y && e.m === s.m && e.d === s.d) return head;
  return `${head}〜${e.y === s.y ? "" : `${e.y}年`}${e.m}月${e.d}日`;
}

/** 「2026.10.29〜12.15」（トップのカード用） */
export function formatSessionPeriodWithDots(
  start: string,
  end: string | null
): string {
  const s = parseYmd(start);
  const head = `${s.y}.${s.m}.${s.d}`;
  if (!end) return `${head}〜`;
  const e = parseYmd(end);
  return `${head}〜${e.y === s.y ? "" : `${e.y}.`}${e.m}.${e.d}`;
}

/** 今日から見た会期の状態 */
export function sessionStatus(
  start: string,
  end: string | null,
  today: string
): SessionStatus {
  if (today < start.slice(0, 10)) return "upcoming";
  if (end && today > end.slice(0, 10)) return "closed";
  return "open";
}

/** 最終日までの日数（今日が最終日なら 0）。最終日が分からなければ null */
export function daysUntilEnd(end: string | null, today: string): number | null {
  if (!end) return null;
  const e = parseYmd(end);
  const t = parseYmd(today);
  const ms = Date.UTC(e.y, e.m - 1, e.d) - Date.UTC(t.y, t.m - 1, t.d);
  return Math.round(ms / 86_400_000);
}

/** 会期の議案一覧の見出しの下の 1 行 */
export function describeSession(
  start: string,
  end: string | null,
  today: string
): string {
  const period = formatSessionPeriod(start, end);
  switch (sessionStatus(start, end, today)) {
    case "upcoming":
      return end ? `${period}に開かれる予定です` : `${period}開かれる予定です`;
    case "closed":
      return `${period}に開かれました`;
    case "open": {
      if (!end) return `${period}開かれています`;
      const left = daysUntilEnd(end, today) ?? 0;
      return left === 0
        ? `${period}（今日が最終日です）`
        : `${period}（開会中・最終日まであと${left}日）`;
    }
  }
}
