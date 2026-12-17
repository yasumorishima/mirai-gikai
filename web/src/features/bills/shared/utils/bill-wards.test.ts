import { describe, expect, it } from "vitest";
import { billIdsInWard, countBillsByWard, findWard } from "./bill-wards";

const wards = ["鶴見区", "西区", "中区", "南区", "港南区"];
const billWards = {
  b2: ["西区", "中区"],
  b1: ["中区"],
  b3: ["港南区"],
};

describe("findWard", () => {
  it("一覧にある名前だけを返す（「南区」と「港南区」を取り違えない）", () => {
    expect(findWard(wards, "中区")).toBe("中区");
    expect(findWard(wards, " 南区 ")).toBe("南区");
    expect(findWard(wards, "南")).toBeUndefined();
    expect(findWard(wards, "川崎区")).toBeUndefined();
    expect(findWard(wards, undefined)).toBeUndefined();
    expect(findWard(wards, "")).toBeUndefined();
  });
});

describe("billIdsInWard", () => {
  it("その区がある議案の id を id の順で返す", () => {
    expect(billIdsInWard(billWards, "中区")).toEqual(["b1", "b2"]);
    expect(billIdsInWard(billWards, "南区")).toEqual([]);
  });
});

describe("countBillsByWard", () => {
  it("区の並びのまま、0 件の区も入れて数える", () => {
    expect(countBillsByWard(billWards, wards)).toEqual([
      { ward: "鶴見区", count: 0 },
      { ward: "西区", count: 1 },
      { ward: "中区", count: 2 },
      { ward: "南区", count: 0 },
      { ward: "港南区", count: 1 },
    ]);
  });

  it("一覧に無い区は数えない", () => {
    expect(countBillsByWard({ b: ["川崎区"] }, ["中区"])).toEqual([
      { ward: "中区", count: 0 },
    ]);
  });
});
