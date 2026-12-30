import { expect, it } from "vitest";
import { billNoun } from "./bill-noun";

it("番号から呼び方を決める", () => {
  expect(billNoun("令和2年度請願第4号")).toBe("請願");
  expect(billNoun("陳情第1号")).toBe("陳情");
  expect(billNoun("市第12号議案")).toBe("議案");
  expect(billNoun(null)).toBe("議案");
});
