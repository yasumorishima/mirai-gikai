import { describe, expect, it } from "vitest";
import { buildUpcomingCalendar } from "./upcoming-calendar";
import { buildUpcomingChanges } from "./upcoming-changes";

const calendar = (dates: string[], today = "2026-12-23") =>
  buildUpcomingCalendar(
    buildUpcomingChanges(
      Object.fromEntries(dates.map((date, i) => [`b${i}`, [{ date }]])),
      dates.map((_, i) => ({
        id: `b${i}`,
        status: i === 0 ? ("in_committee" as const) : ("approved" as const),
        title: `題${i}`,
        themes: [],
      })),
      today
    ),
    today
  );

describe("buildUpcomingCalendar", () => {
  it("始まるものがある年だけ 12 か月を出し、月ごとに 1 件ずつの印にする", () => {
    const [year, ...rest] = calendar([
      "2027-04-01",
      "2027-04-15",
      "2027-01-01",
    ]);
    expect(rest).toEqual([]);
    if (year.kind !== "year") throw new Error("年のます目が無い");
    expect(year.label).toBe("令和9年（2027年）");
    expect(year.total).toBe(3);
    expect(year.months).toHaveLength(12);
    expect(year.months[0].marks).toEqual([{ beforeVote: false }]);
    expect(year.months[3]).toEqual({
      key: "2027-04",
      month: 4,
      marks: [{ beforeVote: true }, { beforeVote: false }],
    });
    expect(year.months[4].marks).toEqual([]);
  });

  it("あいだの無い年は 1 つにまとめる", () => {
    const labels = (dates: string[]) => calendar(dates).map((y) => y.label);
    expect(labels(["2027-04-01", "2029-04-01"])[1]).toBe("令和10年（2028年）");
    expect(labels(["2027-04-01", "2030-04-01"])).toEqual([
      "令和9年（2027年）",
      "令和10年（2028年）〜令和11年（2029年）",
      "令和12年（2030年）",
    ]);
  });

  it("今年の過ぎた月は出さない（今の月は出す）", () => {
    const [year] = calendar(["2027-07-01", "2027-09-01"], "2027-06-10");
    if (year.kind !== "year") throw new Error("年のます目が無い");
    expect(year.months.map((m) => m.month)).toEqual([6, 7, 8, 9, 10, 11, 12]);
  });

  it("始まる月が 1 つだけの年は、その月だけを出す", () => {
    const [year] = calendar(["2029-04-01", "2029-04-15"]);
    if (year.kind !== "year") throw new Error("年のます目が無い");
    expect(year.months.map((m) => m.month)).toEqual([4]);
    expect(year.total).toBe(2);
  });

  it("1 つの議案が何回かに分けて始まるときは、それぞれの月に数え、年をまたいでも一覧と同じ件数になる", () => {
    const today = "2026-11-10";
    const dates = [
      "2026-10-01",
      "2026-11-15",
      "2026-12-01",
      "2027-01-01",
      "2027-04-01",
    ];
    const list = buildUpcomingChanges(
      { a: dates.map((date) => ({ date })) },
      [{ id: "a", status: "approved", title: "題", themes: [] }],
      today
    );
    const years = buildUpcomingCalendar(list, today);
    expect(
      years.map((y) => y.kind === "year" && [y.total, y.months.length])
    ).toEqual([
      [2, 2],
      [2, 12],
    ]);
    expect(list.flatMap((m) => m.days).length).toBe(4);
  });

  it("始まるものが無ければ空", () => {
    expect(calendar([])).toEqual([]);
  });
});
