import type { ScheduleDay, ScheduleSessionView } from "./council-schedule";

/** 決められた記号に「\」を付ける（iCalendar の文字の決まり） */
function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
}

/** 1 行は 75 バイトまで。長い行は折り返して、続きの行の頭に空白を置く */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      out.push(current);
      current = " ";
      bytes = 1;
    }
    current += char;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n");
}

/** 「2027-01-31」→ 次の日の「20270201」（終日の予定の終わりは、次の日を書く） */
function nextDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1))
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");
}

/** 予定の題と中身（終わる時刻は市のページに無いので、始まる時刻を題に書く） */
function describeDay(
  day: ScheduleDay,
  councilName: string,
  scheduleUrl: string
): { title: string; details: string } {
  const time = day.items.find((i) => i.time)?.time;
  return {
    title: `${councilName} 本会議${time ? `（${time}から）` : ""}`,
    details: [
      ...day.items.map((i) => `${i.time ?? "続けて"} ${i.label}`),
      "",
      "日程は変わることがあります。前の日に、日程のページで確かめてください。",
      scheduleUrl,
    ].join("\n"),
  };
}

/**
 * Google カレンダーの「予定を足す」画面を、その日の本会議を入れて開くアドレス。
 * スマートフォンの Google カレンダーはファイルを読み込めないので、日ごとに用意する。
 */
export function googleCalendarUrl(
  day: ScheduleDay,
  councilName: string,
  scheduleUrl: string
): string {
  const { title, details } = describeDay(day, councilName, scheduleUrl);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${day.date.replaceAll("-", "")}/${nextDay(day.date)}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** まだ来ていない（今日を含む）本会議の日があるか */
export function hasComingDays(session: ScheduleSessionView): boolean {
  return session.days.some((d) => d.state !== "past");
}

/**
 * 本会議の日を、カレンダーのアプリに入れるファイル（iCalendar）にする。
 * 終わる時刻は市のページに無いので、終日の予定にする。
 */
export function buildPlenaryCalendar({
  session,
  siteName,
  councilName,
  scheduleUrl,
  now,
}: {
  session: ScheduleSessionView;
  siteName: string;
  councilName: string;
  scheduleUrl: string;
  now: Date;
}): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const host = new URL(scheduleUrl).host;
  const events = session.days
    .filter((d) => d.state !== "past")
    .flatMap((day) => {
      const { title, details } = describeDay(day, councilName, scheduleUrl);
      return [
        "BEGIN:VEVENT",
        `UID:plenary-${day.date}@${host}`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${day.date.replaceAll("-", "")}`,
        `DTEND;VALUE=DATE:${nextDay(day.date)}`,
        `SUMMARY:${escapeText(title)}`,
        `DESCRIPTION:${escapeText(details)}`,
        `URL:${scheduleUrl}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
      ];
    });
  return `${[
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${escapeText(siteName)}//JA`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ]
    .map(foldLine)
    .join("\r\n")}\r\n`;
}
