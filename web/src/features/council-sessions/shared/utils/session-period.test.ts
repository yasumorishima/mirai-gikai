import { describe, expect, it } from "vitest";
import {
  daysUntilEnd,
  describeSession,
  formatSessionPeriod,
  formatSessionPeriodWithDots,
  sessionStatus,
  todayInJapan,
} from "./session-period";

describe("todayInJapan", () => {
  it("UTC で前の日でも日本時間の日付を返す", () => {
    expect(todayInJapan(new Date("2026-12-14T15:30:00Z"))).toBe("2026-12-15");
    expect(todayInJapan(new Date("2026-12-14T14:59:00Z"))).toBe("2026-12-14");
  });
});

describe("formatSessionPeriod", () => {
  it("同じ年なら終わりの年を書かない", () => {
    expect(formatSessionPeriod("2026-10-29", "2026-12-15")).toBe(
      "2026年10月29日〜12月15日"
    );
  });

  it("年をまたぐときは終わりの年も書く", () => {
    expect(formatSessionPeriod("2025-12-20", "2026-01-10")).toBe(
      "2025年12月20日〜2026年1月10日"
    );
  });

  it("1 日だけの会期は 1 つの日付", () => {
    expect(formatSessionPeriod("2023-06-27", "2023-06-27")).toBe(
      "2023年6月27日"
    );
  });

  it("最終日が分からなければ「から」", () => {
    expect(formatSessionPeriod("2026-10-29", null)).toBe("2026年10月29日から");
  });
});

describe("formatSessionPeriodWithDots", () => {
  it("ドット区切りで、同じ年なら終わりの年を書かない", () => {
    expect(formatSessionPeriodWithDots("2026-10-29", "2026-12-15")).toBe(
      "2026.10.29〜12.15"
    );
    expect(formatSessionPeriodWithDots("2025-12-20", "2026-01-10")).toBe(
      "2025.12.20〜2026.1.10"
    );
    expect(formatSessionPeriodWithDots("2026-10-29", null)).toBe(
      "2026.10.29〜"
    );
  });
});

describe("sessionStatus", () => {
  it("初日の前・会期中（初日と最終日を含む）・最終日の後", () => {
    expect(sessionStatus("2027-01-27", "2027-03-16", "2026-12-15")).toBe(
      "upcoming"
    );
    expect(sessionStatus("2026-10-29", "2026-12-15", "2026-10-29")).toBe(
      "open"
    );
    expect(sessionStatus("2026-10-29", "2026-12-15", "2026-12-15")).toBe(
      "open"
    );
    expect(sessionStatus("2026-10-29", "2026-12-15", "2026-12-16")).toBe(
      "closed"
    );
    expect(sessionStatus("2026-10-29", null, "2027-05-01")).toBe("open");
  });
});

describe("daysUntilEnd", () => {
  it("最終日までの日数（月をまたいでも数える）", () => {
    expect(daysUntilEnd("2026-12-15", "2026-11-30")).toBe(15);
    expect(daysUntilEnd("2026-12-15", "2026-12-15")).toBe(0);
    expect(daysUntilEnd(null, "2026-12-15")).toBeNull();
  });
});

describe("describeSession", () => {
  it("会期の状態に合わせて書く", () => {
    expect(describeSession("2026-09-07", "2026-09-25", "2026-12-15")).toBe(
      "2026年9月7日〜9月25日に開かれました"
    );
    expect(describeSession("2026-10-29", "2026-12-15", "2026-12-10")).toBe(
      "2026年10月29日〜12月15日（開会中・最終日まであと5日）"
    );
    expect(describeSession("2026-10-29", "2026-12-15", "2026-12-15")).toBe(
      "2026年10月29日〜12月15日（今日が最終日です）"
    );
    expect(describeSession("2027-01-27", "2027-03-16", "2026-12-15")).toBe(
      "2027年1月27日〜3月16日に開かれる予定です"
    );
    expect(describeSession("2026-10-29", null, "2026-12-15")).toBe(
      "2026年10月29日から開かれています"
    );
  });
});
