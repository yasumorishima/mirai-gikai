import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  type Budget,
  budgetFiscalYear,
  budgetsPath,
  buildBudgetsFromRepo,
  parseYen,
  readBudgetTables,
} from "./budgets";

describe("parseYen", () => {
  it.each([
    ["約1兆7,400億1,641万円", 1_740_016_410_000],
    ["200億円", 20_000_000_000],
    ["1,000円", 1000],
    ["9,758億9,700万円", 975_897_000_000],
  ])("%s", (text, yen) => {
    expect(parseYen(text)).toBe(yen);
  });

  it("読めない形なら止まる", () => {
    expect(() => parseYen("10億円くらい")).toThrow("金額の形");
    expect(() => parseYen("円")).toThrow("金額の形");
  });
});

describe("budgetFiscalYear", () => {
  it.each([
    ["令和８年度横浜市一般会計予算", 2026],
    ["令和元年度横浜市一般会計予算", 2019],
    ["令和8年度横浜市一般会計補正予算（第1号）", null],
    ["令和２年度横浜市一般会計予算におけるＩＲ推進事業の削除について", null],
  ])("%s → %s", (name, year) => {
    expect(budgetFiscalYear(name)).toBe(year);
  });
});

const tables = (council: string) => `### 歳入
| 款 | 金額 |
|---|---|
| 1 市税 | 60億円 |
| 2 市債 | 40億円 |
| 歳入合計 | 100億円 |

### 歳出
| 款 | 金額 |
|---|---|
| 1 議会費 | ${council} |
| 2 教育費 | 70億円 |
| 歳出合計 | 100億円 |
`;

describe("readBudgetTables", () => {
  it("番号を外して、款ごとの額を読む", () => {
    expect(readBudgetTables(tables("30億円"))).toEqual({
      total: 10_000_000_000,
      spending: [
        ["議会費", 3_000_000_000],
        ["教育費", 7_000_000_000],
      ],
      income: [
        ["市税", 6_000_000_000],
        ["市債", 4_000_000_000],
      ],
    });
  });

  it("足した額が合計と合わなければ止まる", () => {
    expect(() => readBudgetTables(tables("20億円"))).toThrow("合計");
  });
});

describe("budgets.json", () => {
  it("今ある年度の中身が、要約の表と同じ（違ったら build-budgets で作り直す）", async () => {
    const saved: Budget[] = JSON.parse(await readFile(budgetsPath, "utf8"));
    const built = await buildBudgetsFromRepo();
    // 新しい年度の要約が入っただけでは止めない（要約の PR が通らなくなるため）
    const years = new Set(saved.map((b) => b.fiscalYear));
    expect(saved.length).toBeGreaterThan(0);
    expect(built.filter((b) => years.has(b.fiscalYear))).toEqual(saved);
  });
});
