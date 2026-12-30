import { describe, expect, it } from "vitest";
import { accountOf, buildAccountHistory } from "./account-history";

const bill = (id: string, name: string) => ({
  id,
  name,
});

describe("accountOf", () => {
  it.each([
    ["令和８年度横浜市一般会計予算", "一般会計", "budget", 2026],
    [
      "令和６年度横浜市一般会計補正予算（第６号）についての専決処分報告",
      "一般会計",
      "extra",
      2024,
    ],
    ["令和元年度横浜市一般会計補正予算（第２号）", "一般会計", "extra", 2019],
    ["平成30年度横浜市一般会計歳入歳出決算", "一般会計", "settlement", 2018],
    [
      "令和４年度 横浜市下水道事業決算報告書その他財務諸表",
      "下水道事業会計",
      "settlement",
      2022,
    ],
  ])("%s", (name, account, kind, year) => {
    expect(accountOf(name)).toMatchObject({ account, kind, year });
  });
  it("予算の名前が入っていても、予算や決算の議案でないものは入れない", () => {
    expect(accountOf("主要事業の予算執行実績報告")).toBeNull();
  });
});

describe("buildAccountHistory", () => {
  const bills = [
    bill("b7", "令和7年度横浜市下水道事業会計予算"),
    bill("b8", "令和8年度横浜市下水道事業会計予算"),
    bill("b6", "令和6年度横浜市下水道事業会計予算"),
    bill("s7", "令和7年度横浜市下水道事業決算報告書その他財務諸表"),
    bill("e7", "令和7年度横浜市下水道事業会計補正予算（第1号）"),
    bill("x", "令和7年度横浜市水道事業会計予算"),
  ];
  it("同じ年度のほかの議案と、ほかの年度の予算を並べる", () => {
    expect(buildAccountHistory(bills[0], bills)).toEqual({
      account: "下水道事業会計",
      sameYear: [
        { id: "e7", label: "補正予算（第1号）" },
        { id: "s7", label: "決算" },
      ],
      otherYears: [
        { id: "b8", label: "令和8年度" },
        { id: "b6", label: "令和6年度" },
      ],
      sameYearLabel: "令和7年度の、ほかの議案",
      otherYearsLabel: "ほかの年度の予算",
    });
  });
  it("補正予算のページでは、ほかの年度の初めの予算を出す", () => {
    const found = buildAccountHistory(bills[4], bills);
    expect(found?.sameYear.map((b) => b.id)).toEqual(["b7", "s7"]);
    expect(found?.otherYears.map((b) => b.id)).toEqual(["b8", "b6"]);
  });
  it("ほかに無い・予算でない議案は null", () => {
    expect(buildAccountHistory(bills[5], bills)).toBeNull();
    expect(
      buildAccountHistory(bill("z", "横浜市手数料条例の一部改正"), bills)
    ).toBeNull();
  });
});
