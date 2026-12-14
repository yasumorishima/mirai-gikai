import { describe, expect, it } from "vitest";
import { splitPhrases } from "./split-phrases";

describe("splitPhrases", () => {
  it("語の途中では分けない", () => {
    const phrases = splitPhrases(
      "このサービスは政党チームみらいが運営しているものではありません"
    );
    expect(phrases.length).toBeGreaterThan(1);
    // 「ありま／せん」のように語の途中で切れない
    expect(phrases.at(-1)).toMatch(/ありません$/);
    expect(phrases.some((p) => p.endsWith("ありま"))).toBe(false);
  });

  it("分けた文字をつなぐと元の文に戻る（数字・英字・記号を含む）", () => {
    const text =
      "令和8年第4回定例会以降の議案には、すべて要約があります（70件中1件）。GitHub";
    expect(splitPhrases(text).join("")).toBe(text);
  });

  it("空の文は空の配列", () => {
    expect(splitPhrases("")).toEqual([]);
  });
});
