import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { themeIcon } from "./theme-icon";

describe("themeIcon", () => {
  it("横浜のテーマ全部（tags.json）に線の絵がある", () => {
    const tags = JSON.parse(
      readFileSync(
        path.resolve(__dirname, "../../../../../../data/yokohama/tags.json"),
        "utf8"
      )
    ) as { name: string }[];
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) {
      expect(themeIcon(tag.name), tag.name).not.toBeNull();
    }
  });

  it("テーマごとに違う絵になる", () => {
    const names = [
      "子育て・教育",
      "福祉・医療",
      "防災・防犯",
      "まちづくり・道路",
      "交通",
      "環境・ごみ・公園",
      "港・経済",
      "文化・スポーツ",
      "予算・税・料金",
      "市役所・市会のしくみ",
    ];
    expect(new Set(names.map(themeIcon)).size).toBe(names.length);
  });

  it("決めていないテーマは null", () => {
    expect(themeIcon("その他")).toBeNull();
  });
});
