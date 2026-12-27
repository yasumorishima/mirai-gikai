import { describe, expect, it } from "vitest";
import budgets from "../../../../../../data/yokohama/budgets.json";
import {
  ACCOUNT_GROUPS,
  type Budget,
  comparableBudget,
  compareSpent,
  findBudgetPlace,
  fiscalYearName,
  formatDiff,
  formatOku,
  formatYen,
  groupAccounts,
  groupRows,
  groupTrends,
  INCOME_GROUPS,
  pickBudget,
  SPENDING_GROUPS,
} from "./budget-view";

const all = budgets as unknown as Budget[];

describe("groupRows", () => {
  it.each(
    all.map((b) => [b.fiscalYear, b] as const)
  )("%s 年度：全部の款にまとめ方があり、足すと総額になる", (_, budget) => {
    for (const [rows, defs] of [
      [budget.spending, SPENDING_GROUPS],
      [budget.income, INCOME_GROUPS],
    ] as const) {
      const names = defs.flatMap((d) => d.names);
      expect(rows.filter(([name]) => !names.includes(name))).toEqual([]);
      const groups = groupRows(rows, defs, budget.total);
      const sum = groups.reduce((acc, g) => acc + g.yen, 0);
      expect(Math.abs(sum - budget.total)).toBeLessThan(1e6);
      const per = groups.reduce((acc, g) => acc + g.per10000, 0);
      expect(Math.abs(per - 10000)).toBeLessThanOrEqual(5);
    }
  });

  it("額の大きい順に並べ、知らない款は「そのほか」に入れる", () => {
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
    expect(groupRows([["x", 1]], defs, 1).map((g) => g.label)).toEqual([
      "そのほか",
    ]);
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

describe("formatYen", () => {
  it.each([
    [6_787_000_000, "6,787,000,000円（67億8,700万円）"],
    [1_057_939_300, "1,057,939,300円（約10億5,794万円）"],
    [600_000_000, "600,000,000円（6億円）"],
  ])("%s → %s", (yen, text) => {
    expect(formatYen(yen)).toBe(text);
  });
});

describe("compareSpent", () => {
  it.each(
    all.flatMap((b) =>
      b.settlement ? [[b.fiscalYear, b, b.settlement] as const] : []
    )
  )("%s 年度：どのまとまりにも予算があり、足すと使った額になる", (_, budget, settlement) => {
    const groups = compareSpent(budget, settlement);
    const sum = groups.reduce((acc, g) => acc + g.spent, 0);
    expect(Math.abs(sum - settlement.spent)).toBeLessThan(1e6);
    expect(groups.filter((g) => g.planned === 0)).toEqual([]);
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

describe("formatDiff", () => {
  it.each([
    [12_200_000_000, "の差 ＋122億円"],
    [-60_000_000, "の差 −6,000万円"],
    [-40_000_000, "ほぼ同じ"],
    [0, "ほぼ同じ"],
  ])("%i は %s", (yen, text) => {
    expect(formatDiff(yen)).toBe(text);
  });
});

describe("comparableBudget", () => {
  const of = (year: number) =>
    comparableBudget(all, pickBudget(all, String(year)))?.fiscalYear ?? null;

  it("前の年度が無いとき・表の分け方が変わった年度は、くらべない", () => {
    expect(of(2026)).toBe(2025);
    expect(of(2024)).toBeNull();
    expect(of(2020)).toBeNull();
  });
});

describe("groupAccounts", () => {
  it.each(
    all.map((b) => [b.fiscalYear, b] as const)
  )("%s 年度：全部の会計に、ふだんの言葉での名前がある", (_, budget) => {
    const groups = groupAccounts(budget.accounts);
    expect(groups.flatMap((g) => g.accounts)).toHaveLength(
      budget.accounts.length
    );
    const names = ACCOUNT_GROUPS.flatMap((g) => g.accounts.map((a) => a.name));
    expect(budget.accounts.filter((a) => !names.includes(a.name))).toEqual([]);
  });

  it("額の大きい順に並べ、知らない会計は最後に名前のまま出す", () => {
    const account = (name: string, yen: number) => ({
      name,
      yen,
      kind: "special" as const,
      billId: name,
    });
    expect(
      groupAccounts([
        account("新しい会計", 9),
        account("下水道事業会計", 1),
        account("水道事業会計", 2),
      ]).map((g) => g.accounts.map((a) => a.label))
    ).toEqual([["水道", "下水道"], ["新しい会計"]]);
  });
});

describe("findBudgetPlace", () => {
  // 途中で変えた分も、ほかの会計もそろっている年度
  const budget = pickBudget(all, "2026");

  it("当初予算・途中で変えた分・ほかの会計のどれか", () => {
    const { fiscalYear } = budget;
    expect(findBudgetPlace(all, budget.billId)).toEqual({
      fiscalYear,
      part: "spending",
    });
    expect(findBudgetPlace(all, budget.changes[0].billId)?.part).toBe(
      "changes"
    );
    expect(findBudgetPlace(all, budget.accounts[0].billId)?.part).toBe(
      "accounts"
    );
    expect(findBudgetPlace(all, "x")).toBeNull();
  });
});

describe("groupTrends", () => {
  const trends = groupTrends(all);

  it("どの分野も全部の年度を古い順に持ち、いちばん多い年度を 100 にする", () => {
    const fiscalYears = all.map((b) => b.fiscalYear).sort((a, b) => a - b);
    expect(trends.length).toBeGreaterThanOrEqual(SPENDING_GROUPS.length);
    for (const { years } of trends) {
      expect(years.map((y) => y.fiscalYear)).toEqual(fiscalYears);
      expect(Math.max(...years.map((y) => y.percent))).toBe(100);
      expect(years.every((y) => y.yen > 0)).toBe(true);
    }
  });

  it("年度ごとに足すと、その年度の総額になる", () => {
    for (const { fiscalYear, total } of all) {
      const sum = trends.reduce(
        (acc, t) =>
          acc + (t.years.find((y) => y.fiscalYear === fiscalYear)?.yen ?? 0),
        0
      );
      expect(Math.abs(sum - total)).toBeLessThan(1e6);
    }
  });

  it("表の分け方が変わったのは、令和6年度だけ", () => {
    expect(
      trends[0].years.filter((y) => y.isNewTable).map((y) => y.fiscalYear)
    ).toEqual([2024]);
  });

  it("予算が無ければ空", () => {
    expect(groupTrends([])).toEqual([]);
  });
});
