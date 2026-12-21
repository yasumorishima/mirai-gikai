import { describe, expect, it } from "vitest";
import {
  billIdsInWard,
  countBillsByWard,
  findWard,
  formatWardPlace,
} from "./bill-wards";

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

describe("formatWardPlace", () => {
  it("区が一つならその名前だけ", () => {
    expect(formatWardPlace(["鶴見区"], "鶴見区")).toBe("鶴見区");
  });

  it("三つまでは、探した区を先にして並べる", () => {
    expect(formatWardPlace(["西区", "中区", "鶴見区"], "鶴見区")).toBe(
      "鶴見区・西区・中区"
    );
  });

  it("四つ以上は数でまとめる", () => {
    expect(formatWardPlace(["西区", "中区", "鶴見区", "南区"], "鶴見区")).toBe(
      "鶴見区など4区"
    );
  });

  it("10 以上の区でも「など N 区」と書く", () => {
    const many = Array.from({ length: 13 }, (_, i) => `区${i}`);
    expect(formatWardPlace([...many, "鶴見区"], "鶴見区")).toBe(
      "鶴見区など14区"
    );
  });

  it("同じ区が二度あっても一つに数える", () => {
    expect(formatWardPlace(["鶴見区", "鶴見区", "西区"], "鶴見区")).toBe(
      "鶴見区・西区"
    );
  });
});
