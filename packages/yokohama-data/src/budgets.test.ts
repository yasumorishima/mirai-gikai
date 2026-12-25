import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  type Budget,
  budgetChangeOf,
  budgetFiscalYear,
  budgetsPath,
  buildBudgetsFromRepo,
  chainChanges,
  isDecided,
  otherAccountOf,
  parseYen,
  readBudgetChange,
  readBudgetTables,
  readOtherAccount,
  readSettlement,
  settlementFiscalYear,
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

describe("budgetChangeOf・otherAccountOf", () => {
  it("一般会計の補正予算だけから、年度と号を読む", () => {
    expect(
      budgetChangeOf("令和８年度横浜市一般会計補正予算（第３号）")
    ).toEqual({
      fiscalYear: 2026,
      number: 3,
    });
    expect(
      budgetChangeOf("令和元年度横浜市一般会計補正予算（第１号）")?.fiscalYear
    ).toBe(2019);
    expect(budgetChangeOf("令和８年度横浜市一般会計予算")).toBeNull();
    expect(
      budgetChangeOf("令和８年度横浜市水道事業会計補正予算（第１号）")
    ).toBeNull();
  });

  it("一般会計のほかの当初予算だけから、会計の名前を読む", () => {
    expect(otherAccountOf("令和８年度横浜市水道事業会計予算")).toEqual({
      fiscalYear: 2026,
      name: "水道事業会計",
    });
    expect(otherAccountOf("令和８年度横浜市一般会計予算")).toBeNull();
    expect(
      otherAccountOf("令和８年度横浜市水道事業会計補正予算（第１号）")
    ).toBeNull();
  });
});

describe("readBudgetChange", () => {
  it.each([
    [
      "総額にそれぞれ約15億8,414万円を追加し、総額をそれぞれ約2兆1,009億2,626万円とします。",
      1_584_140_000,
      2_100_926_260_000,
    ],
    [
      "総額からそれぞれ4,564万円を減額し、約1兆9,379億5,368万円とする補正予算です。",
      -45_640_000,
      1_937_953_680_000,
    ],
    ["9,998万円を追加した補正予算の報告です。", 99_980_000, null],
  ])("%s", (text, yen, total) => {
    expect(readBudgetChange(text)).toEqual({ yen, total });
  });

  it("増減の額が無ければ止まる", () => {
    expect(() => readBudgetChange("予算を変えます。")).toThrow("増減");
  });
});

describe("chainChanges", () => {
  const change = (number: number, yen: number, total: number | null) => ({
    number,
    yen,
    total,
    billId: `b${number}`,
    title: `第${number}号`,
  });

  it("号の順につなぎ、総額が書いていなければ足して出す", () => {
    const chain = chainChanges(1_000_000_000, [
      change(2, -100_000_000, 1_100_000_000),
      change(1, 200_000_000, null),
    ]);
    expect(chain.map((c) => [c.number, c.total])).toEqual([
      [1, 1_200_000_000],
      [2, 1_100_000_000],
    ]);
  });

  it("途中の号がまだ無ければ、その前までにする", () => {
    expect(
      chainChanges(1_000_000_000, [
        change(1, 100_000_000, null),
        change(3, 100_000_000, null),
      ])
    ).toHaveLength(1);
  });

  it("総額が合わなければ止まる", () => {
    expect(() =>
      chainChanges(1_000_000_000, [change(1, 100_000_000, 1_300_000_000)])
    ).toThrow("第1号");
  });
});

describe("isDecided", () => {
  it.each([
    ["可決", true],
    ["附帯意見を付して可決", true],
    ["承認", true],
    ["認定", true],
    ["不認定", false],
    ["否決", false],
    ["不承認", false],
    ["修正可決", false],
    ["撤回", false],
    [null, false],
  ])("%s → %s", (result, decided) => {
    expect(isDecided(result)).toBe(decided);
  });
});

describe("readOtherAccount", () => {
  it("特別会計は、歳入歳出の総額", () => {
    expect(
      readOtherAccount(
        "歳入歳出予算の総額を、歳入歳出それぞれ約34億726万円と定めます。"
      )
    ).toEqual({ kind: "special", yen: 3_407_260_000 });
  });

  const enterprise = (
    short: string
  ) => `| 支出 | 第1款 水道事業費用 | 約80億円 |
| 支出 |  第1項 営業費用 | 約70億円 |
| 収入 | 第1款 水道事業資本的収入 | 20億円 |
| 支出 | **第1款 水道事業資本的支出** | **50億円** |
資本的収入額が資本的支出額に対して不足する額（${short}）は、積立金で補塡します。`;

  it("公営企業会計は、2 つの支出の款の和（項は足さない）", () => {
    expect(readOtherAccount(enterprise("約30億円"))).toEqual({
      kind: "enterprise",
      yen: 13_000_000_000,
    });
  });

  it("不足額と合わなければ止まる", () => {
    expect(() => readOtherAccount(enterprise("約10億円"))).toThrow(
      "資本的支出"
    );
  });
});

describe("settlementFiscalYear", () => {
  it.each([
    ["令和６年度横浜市一般会計歳入歳出決算", 2024],
    ["令和元年度横浜市一般会計歳入歳出決算", 2019],
    ["令和6年度横浜市水道事業会計決算", null],
    ["令和6年度横浜市一般会計予算", null],
  ])("%s → %s", (name, year) => {
    expect(settlementFiscalYear(name)).toBe(year);
  });
});

describe("readSettlement", () => {
  const content = (spent = "900") => `| 区分 | 歳入 | 歳出 |
|---|---|---|
| 予算現額 | 1,000円 | 1,000円 |
| 決算額 | 950円 | 900円 |

| 款 | 予算現額 | 支出済額 | 翌年度繰越額 | 不用額 |
|---|---|---|---|---|
| 1 議会費 | 300 | 280 | 5 | 15 |
| 2 総務費 | 700 | 620 | 45 | 35 |
| 歳出合計 | 1,000 | ${spent} | 50 | 50 |`;

  it("表の形が読めなければ止まる", () => {
    expect(() => readSettlement("本文だけ")).toThrow("使ったお金の表");
  });

  it("款を足した額が合計と合わなければ止まる", () => {
    expect(() => readSettlement(content().replace("620", "520"))).toThrow();
  });
});

describe("budgets.json", () => {
  it("今ある年度の中身が、要約の表と同じ（違ったら build-budgets で作り直す）", async () => {
    const saved: Budget[] = JSON.parse(await readFile(budgetsPath, "utf8"));
    const built = await buildBudgetsFromRepo();
    expect(saved.length).toBeGreaterThan(0);
    // 会期の PR と要約の PR が続けて入ると、次の取り込みまで古いままになる。
    // 新しい年度・新しい補正・そろったばかりの会計が足りないだけでは止めない
    for (const old of saved) {
      const now = built.find((b) => b.fiscalYear === old.fiscalYear);
      expect(now).toEqual({
        ...old,
        changes: now?.changes,
        moreChanges: now?.moreChanges,
        accounts: old.accounts.length > 0 ? old.accounts : now?.accounts,
        settlement: old.settlement ?? now?.settlement,
      });
      expect(now?.changes.slice(0, old.changes.length)).toEqual(old.changes);
    }
    // ほかの会計が全部そろっている（要約がそろう前の新しい年度は空なので、確かめた年度だけ）
    const checked = built.filter((b) => b.fiscalYear <= 2026);
    expect(checked.map((b) => b.accounts.length)).toEqual(Array(7).fill(23));
    // 決算は令和2〜7年度の分があり、使った分・回した分・使わなかった分を足すと予算になる
    const settled = checked.flatMap((b) => b.settlement ?? []);
    expect(settled.length).toBeGreaterThanOrEqual(6);
    for (const s of settled) {
      expect(s.spent + s.carried + s.unused).toBe(s.planned);
      expect(s.income).toBeGreaterThan(s.spent);
    }
  });
});
