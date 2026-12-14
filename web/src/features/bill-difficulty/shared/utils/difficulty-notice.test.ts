import { describe, expect, it } from "vitest";
import { getDifficultyNoticeLines } from "./difficulty-notice";

describe("getDifficultyNoticeLines", () => {
  it("詳しくしたときは、文ごとに分けて返す", () => {
    expect(getDifficultyNoticeLines("hard")).toEqual([
      "説明を詳しくしました。",
      "変わった所を光らせました。",
    ]);
  });

  it("やさしくしたときは、1 行目だけが変わる", () => {
    expect(getDifficultyNoticeLines("normal")).toEqual([
      "説明をやさしくしました。",
      "変わった所を光らせました。",
    ]);
  });

  it("どの行も、狭い画面で 1 行に収まる長さ（13 字以内）", () => {
    for (const level of ["normal", "hard"] as const) {
      for (const line of getDifficultyNoticeLines(level)) {
        expect(line.length).toBeLessThanOrEqual(13);
      }
    }
  });
});
