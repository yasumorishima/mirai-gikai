import { describe, expect, it } from "vitest";
import { buildUpcomingChanges, upcomingBillIds } from "./upcoming-changes";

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

describe("upcomingBillIds", () => {
  it("今日から後の日がある議案だけ（今日も入れる）", () => {
    expect(upcomingBillIds(starts, "2027-01-01")).toEqual(["a", "b", "c", "d"]);
    expect(upcomingBillIds(starts, "2027-01-02")).toEqual(["b", "d"]);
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
