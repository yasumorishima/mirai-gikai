import { describe, expect, it } from "vitest";
import { readingMinutes } from "./reading-minutes";

describe("readingMinutes", () => {
  it("500 字を 1 分として、いちばん近い分にする", () => {
    expect(readingMinutes("あ".repeat(1000))).toBe(2);
    expect(readingMinutes("あ".repeat(1300))).toBe(3);
  });

  it("短くても 1 分", () => {
    expect(readingMinutes("短い文")).toBe(1);
  });

  it("記号・空白・リンクの住所は数えない", () => {
    const text = `## ${"あ".repeat(500)}\n\n- [い](https://example.com/${"x".repeat(900)})`;
    expect(readingMinutes(text)).toBe(1);
  });

  it("本文が無ければ null", () => {
    expect(readingMinutes("")).toBeNull();
    expect(readingMinutes(null)).toBeNull();
    expect(readingMinutes("## \n")).toBeNull();
  });
});
