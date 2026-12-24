import { describe, expect, it } from "vitest";
import { countThemes, mostThemeNote } from "./theme-counts";

const child = { id: "a", label: "子育て・教育👶" };
const port = { id: "b", label: "港・経済⚓" };
const money = { id: "c", label: "予算・税・料金💰" };

describe("countThemes", () => {
  it("1 件にテーマが 2 つあれば、それぞれに数える。0 件のテーマも残す", () => {
    const counts = countThemes(
      [{ tags: [child, port] }, { tags: [child] }, { tags: [] }],
      [port, child, money]
    );
    expect(counts.map((c) => [c.tag.id, c.count])).toEqual([
      ["b", 1],
      ["a", 2],
      ["c", 0],
    ]);
  });
});

describe("mostThemeNote", () => {
  const of = (...n: number[]) =>
    [child, port, money].slice(0, n.length).map((tag, i) => ({
      tag,
      count: n[i],
    }));

  it("いちばん多いテーマを、絵文字なしで出す", () => {
    expect(mostThemeNote(of(3, 1, 2))).toBe("「子育て・教育」の3件");
  });

  it("2 つが同じ数なら両方を出し、3 つ以上なら出さない", () => {
    expect(mostThemeNote(of(3, 3, 2))).toBe(
      "「子育て・教育」と「港・経済」の各3件"
    );
    expect(mostThemeNote(of(2, 2, 2))).toBeNull();
  });

  it("議案が無い・テーマが 1 つだけなら出さない", () => {
    expect(mostThemeNote(of(0, 0))).toBeNull();
    expect(mostThemeNote(of(4))).toBeNull();
    expect(mostThemeNote([])).toBeNull();
  });
});
