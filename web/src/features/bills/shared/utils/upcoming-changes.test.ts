import { describe, expect, it } from "vitest";
import {
  buildRecentChanges,
  buildUpcomingChanges,
  changeBillIds,
  countChanges,
  describeMonth,
  oneYearBefore,
} from "./upcoming-changes";

const starts = {
  a: [
    { date: "2026-04-01", what: "新しい給料表" },
    { date: "2027-01-01", what: "教員に足す額" },
  ],
  b: [{ date: "2027-04-01" }],
  c: [{ date: "2027-01-01" }],
  d: [{ date: "2027-04-01" }],
  old: [{ date: "2019-07-01" }],
};

describe("oneYearBefore", () => {
  it("1 年前の同じ日（うるう日は 3 月 1 日）", () => {
    expect(oneYearBefore("2026-12-24")).toBe("2025-12-24");
    expect(oneYearBefore("2028-02-29")).toBe("2027-03-01");
  });
});

describe("changeBillIds", () => {
  it("1 年前の今日から後の日がある議案だけ", () => {
    expect(changeBillIds(starts, "2027-04-01")).toEqual(["a", "b", "c", "d"]);
    expect(changeBillIds(starts, "2028-01-02")).toEqual(["b", "d"]);
  });
});

describe("buildRecentChanges", () => {
  const bills = [
    { id: "a", status: "approved" as const, title: "給料", themes: [] },
    { id: "b", status: "in_committee" as const, title: "採決前", themes: [] },
    { id: "c", status: "approved" as const, title: "あいさつ", themes: [] },
    { id: "d", status: "rejected" as const, title: "否決", themes: [] },
  ];
  const shown = (today: string) =>
    buildRecentChanges(starts, bills, today).map((m) => [
      m.key,
      countChanges(m),
    ]);

  it("新しい月から並べ、採決の前と否決は出さない", () => {
    expect(shown("2027-04-01")).toEqual([
      ["2027-01", 2],
      ["2026-04", 1],
    ]);
    expect(shown("2027-04-02")).toEqual([["2027-01", 2]]);
  });

  it("今日始まるものは「これから」に出すので、入れない", () => {
    expect(shown("2027-01-01")).toEqual([["2026-04", 1]]);
  });

  it("さかのぼって当てはめるものは、その日に始まったわけではないので出さない", () => {
    const retroactive = {
      c: [{ date: "2026-04-01", what: "給料表（さかのぼって当てはめる）" }],
    };
    expect(buildRecentChanges(retroactive, bills, "2026-12-24")).toEqual([]);
  });

  it("同じ月の中も、新しい日から並べる", () => {
    const [month] = buildRecentChanges(
      { c: [{ date: "2026-04-01" }, { date: "2026-04-15" }] },
      bills,
      "2026-12-24"
    );
    expect(month.days.map((d) => d.date)).toEqual(["2026-04-15", "2026-04-01"]);
  });
});

describe("buildUpcomingChanges", () => {
  const bills = [
    { id: "a", status: "approved" as const, title: "給料のきまり", themes: [] },
    {
      id: "b",
      status: "in_committee" as const,
      title: "使用料",
      themes: ["交通🚌"],
    },
    { id: "c", status: "approved" as const, title: "あいさつ", themes: [] },
    { id: "d", status: "rejected" as const, title: "否決", themes: [] },
    { id: "old", status: "approved" as const, title: "昔", themes: [] },
  ];

  it("月・日ごとにまとめ、日付の順（同じ日は題の順）に並べ、過ぎた日と否決は出さない", () => {
    expect(buildUpcomingChanges(starts, bills, "2026-12-17")).toEqual([
      {
        key: "2027-01",
        label: "令和9年（2027年）1月",
        days: [
          {
            date: "2027-01-01",
            label: "1月1日",
            items: [
              {
                billId: "c",
                date: "2027-01-01",
                title: "あいさつ",
                what: null,
                beforeVote: false,
                themes: [],
              },
              {
                billId: "a",
                date: "2027-01-01",
                title: "給料のきまり",
                what: "教員に足す額",
                beforeVote: false,
                themes: [],
              },
            ],
          },
        ],
      },
      {
        key: "2027-04",
        label: "令和9年（2027年）4月",
        days: [
          {
            date: "2027-04-01",
            label: "4月1日",
            items: [
              {
                billId: "b",
                date: "2027-04-01",
                title: "使用料",
                what: null,
                beforeVote: true,
                themes: ["交通🚌"],
              },
            ],
          },
        ],
      },
    ]);
  });

  it("公開していない議案（bills に無い）は出さない", () => {
    expect(
      buildUpcomingChanges({ x: [{ date: "2027-01-01" }] }, [], "2026-12-17")
    ).toEqual([]);
  });
});

describe("describeMonth", () => {
  const month = (themes: string[][]) =>
    buildUpcomingChanges(
      Object.fromEntries(
        themes.map((_, i) => [`b${i}`, [{ date: "2027-04-01" }]])
      ),
      themes.map((t, i) => ({
        id: `b${i}`,
        status: "approved" as const,
        title: `議案${i}`,
        themes: t,
      })),
      "2026-12-24"
    )[0];

  it("件数と、多いテーマを 2 つまで出す", () => {
    expect(
      describeMonth(
        month([
          ["交通🚌"],
          ["予算・税・料金💴", "子育て・教育👶"],
          ["予算・税・料金💴"],
        ])
      )
    ).toBe("3件　予算・税・料金、交通など");
  });

  it("テーマが 2 つまでなら「など」を付けない", () => {
    expect(describeMonth(month([["交通🚌", "防災・防犯☔"]]))).toBe(
      "1件　交通、防災・防犯"
    );
  });

  it("テーマが無ければ件数だけ", () => {
    expect(describeMonth(month([[], []]))).toBe("2件");
  });
});
