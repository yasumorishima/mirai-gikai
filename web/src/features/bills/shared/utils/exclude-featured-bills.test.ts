import { describe, expect, it } from "vitest";
import { excludeFeaturedBills } from "./exclude-featured-bills";

describe("excludeFeaturedBills", () => {
  it("注目の議案に出たものだけを除き、順番は変えない", () => {
    const bills = [{ id: "a" }, { id: "b" }, { id: "c" }];

    expect(excludeFeaturedBills(bills, new Set(["b"]))).toEqual([
      { id: "a" },
      { id: "c" },
    ]);
  });

  it("全部が注目の議案なら空になる（欄も上のリンクも出さない）", () => {
    const bills = [{ id: "a" }, { id: "b" }];

    expect(excludeFeaturedBills(bills, new Set(["a", "b"]))).toEqual([]);
  });

  it("注目の議案が無ければそのまま返す", () => {
    const bills = [{ id: "a" }];

    expect(excludeFeaturedBills(bills, new Set())).toEqual([{ id: "a" }]);
  });
});
