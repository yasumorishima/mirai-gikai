import { describe, expect, it } from "vitest";
import {
  billWardsInYear,
  billYearsOf,
  countWardsByYear,
  eraYear,
  findYear,
} from "./ward-years";

const billWards = {
  a: ["中区", "西区"],
  b: ["中区"],
  c: ["西区"],
  d: ["中区"],
};
const billYears = { a: 2025, b: 2026, c: 2026 };

describe("countWardsByYear", () => {
  it("新しい年から、0 件の区も入れて数える。年の分からない議案は数えない", () => {
    expect(
      countWardsByYear(billWards, billYears, ["西区", "中区", "南区"])
    ).toEqual([
      { year: 2026, counts: { 西区: 1, 中区: 1, 南区: 0 } },
      { year: 2025, counts: { 西区: 1, 中区: 1, 南区: 0 } },
    ]);
  });
});

describe("billWardsInYear", () => {
  it("その年の議案だけを残す", () => {
    expect(Object.keys(billWardsInYear(billWards, billYears, 2026))).toEqual([
      "b",
      "c",
    ]);
  });
});

describe("eraYear", () => {
  it("和暦にする", () => {
    expect([2018, 2019, 2020, 2026].map(eraYear)).toEqual([
      "2018年",
      "令和元年",
      "令和2年",
      "令和8年",
    ]);
  });
});

describe("findYear", () => {
  it("議案のある年だけを受け付ける", () => {
    const years = [{ year: 2026, counts: {} }];
    expect(findYear(years, "2026")).toBe(2026);
    for (const value of ["9999", "0000", "2026a", "", undefined]) {
      expect(findYear(years, value)).toBeUndefined();
    }
  });
});

describe("billYearsOf", () => {
  it("定例会が始まった年を付ける。定例会の分からない議案は外す", () => {
    expect(
      billYearsOf(
        [
          { id: "a", council_session_id: "s1" },
          { id: "b", council_session_id: null },
          { id: "c", council_session_id: "x" },
        ],
        [{ id: "s1", start_date: "2026-12-01" }]
      )
    ).toEqual({ a: 2026 });
  });
});
