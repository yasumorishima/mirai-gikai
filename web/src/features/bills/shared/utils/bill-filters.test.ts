import { describe, expect, it } from "vitest";
import {
  activeConditions,
  countFacets,
  type FacetBill,
  filterBills,
  filterHeading,
  isIndexable,
  resultFiltersOf,
} from "./bill-filters";
import { findSearchKind } from "./search-kinds";

const bill = (id: string, rest: Partial<FacetBill> = {}): FacetBill => ({
  id,
  year: 2025,
  tags: ["edu"],
  wards: [],
  kind: "ordinance",
  results: ["approved"],
  ...rest,
});

const BILLS = [
  bill("a"),
  bill("b", { year: 2026, tags: ["edu", "bus"], wards: ["中区", "西区"] }),
  bill("c", { results: ["rejected", "split"], kind: "petition" }),
  bill("d", { tags: ["bus"], results: ["approved", "split"], kind: null }),
  bill("e", { year: null, tags: [] }),
];
const ids = (bills: FacetBill[]) => bills.map((b) => b.id).join("");

describe("filterBills", () => {
  it("条件の全部に合うものだけを、元の順で残す", () => {
    expect(ids(filterBills(BILLS, {}))).toBe("abcde");
    expect(ids(filterBills(BILLS, { tag: "edu", year: 2025 }))).toBe("ac");
    expect(ids(filterBills(BILLS, { result: "split" }))).toBe("cd");
    expect(
      ids(filterBills(BILLS, { tag: "bus", ward: "西区", kind: "ordinance" }))
    ).toBe("b");
    expect(ids(filterBills(BILLS, { tag: "bus", year: 2024 }))).toBe("");
  });
});

describe("countFacets", () => {
  it("どのボタンの件数も、押したときに出る数と同じ", () => {
    const filters = { tag: "edu", year: 2025 } as const;
    const counts = countFacets(BILLS, filters);
    for (const key of ["tag", "ward", "kind", "result", "year"] as const) {
      for (const [value, count] of counts[key]) {
        const next = {
          ...filters,
          [key]: key === "year" ? Number(value) : value,
        };
        expect(filterBills(BILLS, next)).toHaveLength(count);
      }
    }
  });

  it("いま選んでいる物は外して数え、ほかの条件は付けたまま数える", () => {
    const counts = countFacets(BILLS, { tag: "edu", year: 2025 });
    expect(Object.fromEntries(counts.year)).toEqual({ 2025: 2, 2026: 1 });
    expect(Object.fromEntries(counts.tag)).toEqual({ edu: 2, bus: 1 });
    // 中区の議案は 2026 年だけなので、2025 年で絞っているあいだは出ない
    expect(counts.ward.size).toBe(0);
  });
});

describe("resultFiltersOf", () => {
  it("賛否が分かれたものは、結果と split の両方に入る", () => {
    expect(resultFiltersOf({ status: "adopted" }, false)).toEqual(["approved"]);
    expect(resultFiltersOf({ status: "rejected" }, true)).toEqual([
      "rejected",
      "split",
    ]);
    expect(resultFiltersOf({ status: "in_committee" }, false)).toEqual([
      "pending",
    ]);
  });

  it("採決をしなかった撤回・取り下げは、否決・不採択と分ける", () => {
    for (const status_note of ["撤回", "取り下げ"]) {
      expect(
        resultFiltersOf({ status: "rejected", status_note }, false)
      ).toEqual(["other"]);
    }
  });
});

describe("filterHeading", () => {
  const theme = { label: "交通 🚌" };
  const petition = findSearchKind("petition");
  it.each([
    [{}, {}, ""],
    [{ year: 2025 }, {}, "令和7年の議案"],
    [{ q: "学校" }, {}, "「学校」の議案"],
    [{ tag: "t", year: 2025 }, { theme }, "テーマ「交通」の議案（令和7年）"],
    [{ kind: "petition" }, { kind: petition }, "請願"],
    [{ result: "split", year: 2025 }, {}, "賛否が分かれた議案（令和7年）"],
    [{ result: "rejected" }, {}, "議案（否決・不採択など）"],
    [
      { q: "バス", ward: "中区", kind: "petition", result: "split" },
      { theme, kind: petition },
      "「バス」・中区・テーマ「交通」の請願（賛否が分かれた）",
    ],
  ] as const)("%o", (filters, named, heading) => {
    expect(filterHeading(filters, named)).toBe(heading);
  });
});

describe("activeConditions", () => {
  it("外すと、その条件だけが無くなる", () => {
    const filters = { q: "学校", year: 2025, result: "approved" } as const;
    expect(activeConditions(filters, {})).toEqual([
      { key: "q", label: "「学校」", without: { ...filters, q: undefined } },
      {
        key: "year",
        label: "令和7年",
        without: { ...filters, year: undefined },
      },
      {
        key: "result",
        label: "可決・採択など",
        without: { ...filters, result: undefined },
      },
    ]);
  });
});

describe("isIndexable", () => {
  it("条件 1 つのものだけを検索エンジンに載せる", () => {
    expect(isIndexable({ tag: "t" })).toBe(true);
    expect(isIndexable({ tag: "t", year: 2025 })).toBe(false);
    expect(isIndexable({ year: 2025 })).toBe(true);
    expect(isIndexable({ tag: "t", ward: "中区" })).toBe(false);
    expect(isIndexable({ q: "学校" })).toBe(false);
  });
});
