import { describe, expect, it } from "vitest";
import { parseWards, pickWards, WARDS } from "./wards";

describe("WARDS（data/yokohama/wards.json）", () => {
  it("横浜市の 18 区を市の並びの順で持つ", () => {
    expect(WARDS).toHaveLength(18);
    expect(WARDS[0]).toBe("鶴見区");
    expect(WARDS.at(-1)).toBe("瀬谷区");
    // 「保土ケ谷区」は市の書き方（大きい「ケ」）
    expect(WARDS).toContain("保土ケ谷区");
  });
});

describe("parseWards", () => {
  it("形の違う一覧を止める", () => {
    expect(() => parseWards([], "x")).toThrow(/空/);
    expect(() => parseWards(["中区", "中区"], "x")).toThrow(/重複/);
    expect(() => parseWards(["中央"], "x")).toThrow(/形が違います/);
    expect(() => parseWards(["中区、西区"], "x")).toThrow(/形が違います/);
    expect(parseWards(["中区", "西区"], "x")).toEqual(["中区", "西区"]);
  });
});

describe("pickWards", () => {
  it("一覧に無い名前を外し、重複をまとめ、市の並びの順にする", () => {
    expect(pickWards(["中区", "川崎区", " 鶴見区", "中区"])).toEqual({
      picked: ["鶴見区", "中区"],
      dropped: ["川崎区"],
    });
    expect(pickWards([])).toEqual({ picked: [], dropped: [] });
  });

  it("すべての区を選んだときは付けない（市の全体の議案）", () => {
    expect(pickWards([...WARDS]).picked).toEqual([]);
  });
});
