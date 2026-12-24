import { describe, expect, it } from "vitest";
import { buildScheduleView } from "./council-schedule";
import {
  buildPlenaryCalendar,
  googleCalendarUrl,
  hasComingDays,
} from "./plenary-calendar";

const SESSION = {
  slug: "r09-1",
  name: "令和9年第1回定例会",
  plenaries: [
    { date: "2027-01-27", time: "10:00", label: "本会議（第1日）会期決定" },
    { date: "2027-01-31", time: "10:00", label: "本会議（第2日）質疑, 付託" },
    { date: "2027-01-31", time: null, label: "本会議（第3日）" },
  ],
};

function build(today: string) {
  const [session] = buildScheduleView([SESSION], today);
  const text = buildPlenaryCalendar({
    session,
    siteName: "テスト議会",
    councilName: "テスト市会",
    scheduleUrl: "https://example.com/schedule",
    now: new Date("2026-12-24T01:02:03.456Z"),
  });
  // 折り返しを戻して、1 行ずつ見る
  return { text, lines: text.replaceAll("\r\n ", "").split("\r\n") };
}

describe("buildPlenaryCalendar", () => {
  it("日ごとに終日の予定を作り、始まる時刻を題に書く", () => {
    const { lines } = build("2026-12-24");
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines).toContain("UID:plenary-2027-01-27@example.com");
    expect(lines).toContain("DTSTAMP:20261224T010203Z");
    expect(lines).toContain("SUMMARY:テスト市会 本会議（10:00から）");
  });

  it("終わりは次の日（月をまたいでも）", () => {
    const { lines } = build("2026-12-24");
    expect(lines).toContain("DTSTART;VALUE=DATE:20270131");
    expect(lines).toContain("DTEND;VALUE=DATE:20270201");
  });

  it("済んだ日は入れず、今日は入れる", () => {
    expect(build("2027-01-31").text).not.toContain("20270127");
    expect(build("2027-01-27").text).toContain("20270127");
  });

  it("記号に印を付け、同じ日の続きの会議も中身に書く", () => {
    const description = build("2026-12-24").lines.filter((l) =>
      l.startsWith("DESCRIPTION:")
    )[1];
    expect(description).toContain("質疑\\, 付託\\n続けて 本会議（第3日）");
  });

  it("どの行も 75 バイトまで", () => {
    for (const line of build("2026-12-24").text.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });
});

describe("googleCalendarUrl", () => {
  it("その日の終日の予定を入れて、足す画面を開く", () => {
    const day = buildScheduleView([SESSION], "2026-12-24")[0].days[1];
    const url = new URL(
      googleCalendarUrl(day, "テスト市会", "https://example.com/schedule")
    );
    expect(url.host).toBe("calendar.google.com");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("dates")).toBe("20270131/20270201");
    expect(url.searchParams.get("text")).toBe("テスト市会 本会議（10:00から）");
    expect(url.searchParams.get("details")).toContain("続けて 本会議（第3日）");
  });
});

describe("hasComingDays", () => {
  it("今日か、これからの日があるときだけ true", () => {
    const at = (today: string) =>
      hasComingDays(buildScheduleView([SESSION], today)[0]);
    expect(at("2027-01-31")).toBe(true);
    expect(at("2027-02-01")).toBe(false);
  });
});
