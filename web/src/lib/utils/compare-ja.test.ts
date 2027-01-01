import { describe, expect, it } from "vitest";
import { compareJa, compareJaNumeric } from "./compare-ja";

const WORDS = [
  "市第10号議案",
  "市第2号議案",
  "請願第1号",
  "水第3号議案",
  "議第１５号議案",
  "横浜市公園条例",
  "ヨコハマ",
  "よこはま",
  "",
  "AI",
  "ａｉ",
];

describe("compareJa", () => {
  it("localeCompare と同じ順に並べる", () => {
    for (const a of WORDS) {
      for (const b of WORDS) {
        expect(Math.sign(compareJa(a, b))).toBe(
          Math.sign(a.localeCompare(b, "ja"))
        );
        expect(Math.sign(compareJaNumeric(a, b))).toBe(
          Math.sign(a.localeCompare(b, "ja", { numeric: true }))
        );
      }
    }
  });

  it("数字は数として比べる", () => {
    expect(["市第10号", "市第2号"].sort(compareJaNumeric)).toEqual([
      "市第2号",
      "市第10号",
    ]);
  });
});
