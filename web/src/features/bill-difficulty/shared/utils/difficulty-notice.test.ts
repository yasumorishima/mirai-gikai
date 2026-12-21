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

  it("議案の説明が無いページでは、議案のページで変わると知らせる", () => {
    expect(getDifficultyNoticeLines("hard", false)).toEqual([
      "説明を詳しくします。",
      "議案のページで変わります。",
    ]);
    expect(getDifficultyNoticeLines("normal", false)).toEqual([
      "説明をやさしくします。",
      "議案のページで変わります。",
    ]);
  });

  it("どの行も、狭い画面で 1 行に収まる長さ（13 字以内）", () => {
    for (const level of ["normal", "hard"] as const) {
      for (const hasContent of [true, false]) {
        for (const line of getDifficultyNoticeLines(level, hasContent)) {
          expect(line.length).toBeLessThanOrEqual(13);
        }
      }
    }
  });
});
