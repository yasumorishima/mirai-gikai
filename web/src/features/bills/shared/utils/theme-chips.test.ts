import { describe, expect, it } from "vitest";
import { sortTagsByOrder, toThemeChips } from "./theme-chips";

describe("toThemeChips", () => {
  const tags = [
    { id: "b", label: "交通🚌", featured_priority: 2 },
    { id: "a", label: "子育て・教育👶", featured_priority: 1 },
    { id: "c", label: "港・経済⚓", featured_priority: 3 },
    { id: "x", label: "並び順なし", featured_priority: null },
  ];

  it("並び順のとおりに並べ、議案の数を数える", () => {
    const links = [{ tag_id: "b" }, { tag_id: "a" }, { tag_id: "b" }];
    expect(toThemeChips(tags, [...links, { tag_id: "c" }])).toEqual([
      { id: "a", label: "子育て・教育👶", count: 1 },
      { id: "b", label: "交通🚌", count: 2 },
      { id: "c", label: "港・経済⚓", count: 1 },
    ]);
  });

  it("議案の無いテーマと並び順の無いテーマは出さない", () => {
    expect(toThemeChips(tags, [{ tag_id: "b" }, { tag_id: "x" }])).toEqual([
      { id: "b", label: "交通🚌", count: 1 },
    ]);
  });

  it("元の配列を並べ替えない", () => {
    const copy = [...tags];
    toThemeChips(tags, []);
    expect(tags).toEqual(copy);
  });
});

describe("sortTagsByOrder", () => {
  it("決まった順に並べ、順に無いものは元の順で後ろに付ける", () => {
    const tags = [{ id: "z" }, { id: "c" }, { id: "y" }, { id: "a" }];
    expect(sortTagsByOrder(tags, ["a", "b", "c"]).map((t) => t.id)).toEqual([
      "a",
      "c",
      "z",
      "y",
    ]);
  });
});
