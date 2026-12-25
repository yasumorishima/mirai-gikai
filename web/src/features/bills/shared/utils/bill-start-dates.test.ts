import { describe, expect, it } from "vitest";
import {
  buildStartDatesView,
  formatStartDate,
  formatStartDay,
  formatStartLine,
  formatStartMonth,
  splitShownStartLines,
} from "./bill-start-dates";

describe("formatStartDate", () => {
  it("令和の日付に西暦の年を添える", () => {
    expect(formatStartDate("2027-04-01")).toBe("令和9年（2027年）4月1日");
  });

  it("令和元年は「元」と書く", () => {
    expect(formatStartDate("2019-07-01")).toBe("令和元年（2019年）7月1日");
  });

  it("令和より前の日は平成で書く", () => {
    expect(formatStartDate("2019-04-30")).toBe("平成31年（2019年）4月30日");
  });

  it("形が違う文字はそのまま返す", () => {
    expect(formatStartDate("令和9年")).toBe("令和9年");
  });
});

describe("formatStartLine", () => {
  it("部分の説明が無いときは日付だけ", () => {
    expect(formatStartLine({ date: "2027-01-01" })).toBe(
      "令和9年（2027年）1月1日から"
    );
  });

  it("部分の説明があるときは後ろに添える", () => {
    expect(formatStartLine({ date: "2027-04-01", what: "占用料" })).toBe(
      "令和9年（2027年）4月1日から：占用料"
    );
  });
});

describe("buildStartDatesView", () => {
  const today = "2026-12-25";
  const starts = [
    { date: "2026-04-01", what: "新しい給料表" },
    { date: "2027-01-01", what: "教員に足す額" },
  ];

  it.each([
    "approved",
    "reported",
    "adopted",
    "partially_adopted",
  ] as const)("結果が出た議案（%s）は一言を添えない", (status) => {
    expect(buildStartDatesView(starts, status, today)?.note).toBeNull();
  });

  it("可決した議案は日付を並べ、一言は添えない", () => {
    expect(buildStartDatesView(starts, "approved", today)).toEqual({
      lines: [
        {
          text: "令和8年（2026年）4月1日から：新しい給料表",
          started: true,
          countdown: null,
        },
        {
          text: "令和9年（2027年）1月1日から：教員に足す額",
          started: false,
          countdown: "あと7日",
        },
      ],
      note: null,
    });
  });

  it.each([
    "preparing",
    "submitted",
    "in_committee",
    "plenary_session",
  ] as const)("結果が出ていない議案（%s）は予定だと添える", (status) => {
    expect(buildStartDatesView(starts, status, today)?.note).toBe(
      "まだ採決の前です。可決されたときの予定です。"
    );
  });

  it("始まる日の当日は「今日から」とし、始まったものに数える", () => {
    expect(
      buildStartDatesView(starts, "approved", "2027-01-01")?.lines[1]
    ).toMatchObject({ started: true, countdown: "今日から" });
  });

  it("採決の前は、日が過ぎていても始まったとは書かない", () => {
    expect(
      buildStartDatesView(starts, "submitted", today)?.lines.map((l) => [
        l.started,
        l.countdown,
      ])
    ).toEqual([
      [false, null],
      [false, null],
    ]);
  });

  it("否決・撤回の議案は出さない", () => {
    expect(buildStartDatesView(starts, "rejected", today)).toBeNull();
  });

  it("始まる日が無い議案は出さない", () => {
    expect(buildStartDatesView([], "approved", today)).toBeNull();
  });
});

describe("splitShownStartLines", () => {
  it("3行までは全部出す", () => {
    expect(splitShownStartLines(["a", "b", "c"])).toEqual({
      shown: ["a", "b", "c"],
      folded: [],
    });
  });

  it("4行からは初めの2行だけ出し、残りを畳む", () => {
    expect(splitShownStartLines(["a", "b", "c", "d"])).toEqual({
      shown: ["a", "b"],
      folded: ["c", "d"],
    });
  });
});

describe("formatStartMonth・formatStartDay", () => {
  it("月の見出しと、その下の日付", () => {
    expect(formatStartMonth("2027-04-01")).toBe("令和9年（2027年）4月");
    expect(formatStartDay("2027-04-01")).toBe("4月1日");
  });
});
