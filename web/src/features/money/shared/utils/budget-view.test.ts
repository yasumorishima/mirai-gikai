import { describe, expect, it } from "vitest";
import budgets from "../../../../../../data/yokohama/budgets.json";
import {
  type Budget,
  fiscalYearName,
  formatOku,
  groupRows,
  INCOME_GROUPS,
  pickBudget,
  SPENDING_GROUPS,
} from "./budget-view";

const all = budgets as unknown as Budget[];

describe("groupRows", () => {
  it.each(
    all.map((b) => [b.fiscalYear, b] as const)
  )("%s 年度：全部の款がどこかに入り、足すと総額になる", (_, budget) => {
    for (const [rows, defs] of [
      [budget.spending, SPENDING_GROUPS],
      [budget.income, INCOME_GROUPS],
    ] as const) {
      const groups = groupRows(rows, defs, budget.total);
      const sum = groups.reduce((acc, g) => acc + g.yen, 0);
      expect(Math.abs(sum - budget.total)).toBeLessThan(1e6);
      const per = groups.reduce((acc, g) => acc + g.per10000, 0);
      expect(Math.abs(per - 10000)).toBeLessThanOrEqual(5);
    }
  });

  it("額の大きい順に並べ、知らない款があれば止まる", () => {
    const defs = [
      { label: "A", note: "", names: ["a"] },
      { label: "B", note: "", names: ["b", "c"] },
    ];
    expect(
      groupRows(
        [
          ["a", 30],
          ["b", 30],
          ["c", 40],
        ],
        defs,
        100
      ).map((g) => [g.label, g.per10000, g.rows.map(([n]) => n)])
    ).toEqual([
      ["B", 7000, ["c", "b"]],
      ["A", 3000, ["a"]],
    ]);
    expect(() => groupRows([["x", 1]], defs, 1)).toThrow("x");
  });
});

describe("formatOku", () => {
  it.each([
    [2_099_342_120_000, "2兆993億円"],
    [2_000_000_000_000, "2兆円"],
    [422_551_270_000, "4,226億円"],
    [50_000_000, "5,000万円"],
    [1000, "1万円未満"],
  ])("%i は %s", (yen, text) => {
    expect(formatOku(yen)).toBe(text);
  });
});

describe("pickBudget", () => {
  it("知らない年度なら、いちばん新しい年度", () => {
    const newest = Math.max(...all.map((b) => b.fiscalYear));
    expect(pickBudget(all, "2021").fiscalYear).toBe(2021);
    expect(pickBudget(all, "1999").fiscalYear).toBe(newest);
    expect(pickBudget(all, undefined).fiscalYear).toBe(newest);
  });
});

describe("fiscalYearName", () => {
  it("令和の年度で書く", () => {
    expect(fiscalYearName(2026)).toBe("令和8年度");
    expect(fiscalYearName(2019)).toBe("令和元年度");
  });
});
