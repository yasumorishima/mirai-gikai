import { describe, expect, it } from "vitest";
import {
  countYears,
  findYear,
  mostYearNote,
  partialYearNote,
  yearBarHeight,
} from "./year-counts";

describe("countYears", () => {
  it("古い年から数え、間の年と範囲の端の年は 0 件で入れる", () => {
    expect(countYears([2023, 2021, 2023], [2020, 2024])).toEqual([
      { year: 2020, count: 0 },
      { year: 2021, count: 1 },
      { year: 2022, count: 0 },
      { year: 2023, count: 2 },
      { year: 2024, count: 0 },
    ]);
  });

  it("範囲の外の年の議案も落とさない", () => {
    expect(countYears([2025], [2023, 2024]).map((y) => y.count)).toEqual([
      0, 0, 1,
    ]);
  });

  it("何も無ければ空", () => {
    expect(countYears([], [])).toEqual([]);
  });
});

describe("findYear", () => {
  it("議案のある年だけを受け付ける", () => {
    const years = [
      { year: 2025, count: 0 },
      { year: 2026, count: 3 },
    ];
    expect(findYear(years, "2026")).toBe(2026);
    for (const value of ["2025", "9999", "02026", "2026a", "", undefined]) {
      expect(findYear(years, value)).toBeUndefined();
    }
  });
});

describe("yearBarHeight", () => {
  it("いちばん多い年を 100 にし、少なくても見える高さにする。0 件は 0", () => {
    expect([200, 100, 1, 0].map((n) => yearBarHeight(n, 200))).toEqual([
      100, 50, 3, 0,
    ]);
    expect(yearBarHeight(0, 0)).toBe(0);
  });
});

describe("partialYearNote", () => {
  it("1 年分より少ない年が並ぶときだけ断る", () => {
    const years = [2019, 2026].map((year) => ({ year, count: 1 }));
    expect(partialYearNote(years, 2026)).toBe(
      "令和元年は5月の定例会からの数です。令和8年は、これまでに要約ができた分です。"
    );
    expect(partialYearNote(years, 2027)).toBe(
      "令和元年は5月の定例会からの数です。"
    );
    expect(partialYearNote(years.slice(1), 2026)).toBe(
      "令和8年は、これまでに要約ができた分です。"
    );
    expect(partialYearNote(years.slice(1), 2027)).toBe("");
  });
});

describe("mostYearNote", () => {
  it("いちばん多い年と件数", () => {
    expect(
      mostYearNote([
        { year: 2019, count: 8 },
        { year: 2026, count: 10 },
      ])
    ).toBe("いちばん多いのは令和8年の10件");
  });

  it("同じ数の年が並ぶときや、1 件も無いときは出さない", () => {
    expect(
      mostYearNote([
        { year: 2025, count: 3 },
        { year: 2026, count: 3 },
      ])
    ).toBe("");
    expect(mostYearNote([{ year: 2026, count: 0 }])).toBe("");
    expect(mostYearNote([])).toBe("");
  });
});
