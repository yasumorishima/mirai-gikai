import { describe, expect, it } from "vitest";
import { billNumberMatcher } from "./bill-number-query";

describe("billNumberMatcher", () => {
  it("種類と番号の合うものだけに当たる", () => {
    const match = billNumberMatcher("請願第12号");
    expect(match?.("請願第12号")).toBe(true);
    expect(match?.("令和2年度請願第12号")).toBe(true);
    expect(match?.("請願第2号")).toBe(false);
    expect(match?.("市第12号議案")).toBe(false);
  });
  it("書き方の違い（全角・空白・「第」や「議案」の省略）を見る", () => {
    expect(billNumberMatcher("市 第５号")?.("市第5号議案")).toBe(true);
    expect(billNumberMatcher("請願12号")?.("請願第12号")).toBe(true);
    expect(billNumberMatcher("市第21号")?.("市第21議案")).toBe(true);
    expect(billNumberMatcher("市報第5号")?.("市第5号議案")).toBe(false);
  });
  it("種類の字が無ければ、どの種類にも当たる", () => {
    const match = billNumberMatcher("第12号");
    expect(match?.("請願第12号")).toBe(true);
    expect(match?.("市第12号議案")).toBe(true);
    expect(match?.(null)).toBe(false);
  });
  it("「議案第5号」は、どの種類にも当たる。「諮問第3号」は諮問市に当たる", () => {
    const match = billNumberMatcher("議案第5号");
    expect(match?.("市第5号議案")).toBe(true);
    expect(match?.("水第5号議案")).toBe(true);
    expect(billNumberMatcher("諮問第3号")?.("諮問市第3号")).toBe(true);
    expect(billNumberMatcher("諮問第3号")?.("市第3号議案")).toBe(false);
  });
  it("種類の字が落ちた番号は、種類を付けて探しても当たる", () => {
    expect(billNumberMatcher("市第86号議案")?.("第86号議案")).toBe(true);
  });
  it("年度・年が付いていれば絞る（1〜3月は前の年度）", () => {
    const fiscal = billNumberMatcher("令和6年度 請願第3号");
    expect(fiscal?.("請願第3号", "2024-05-15")).toBe(true);
    expect(fiscal?.("請願第3号", "2025-01-28")).toBe(true);
    expect(fiscal?.("請願第3号", "2024-01-30")).toBe(false);
    expect(
      billNumberMatcher("令和6年請願第3号")?.("請願第3号", "2024-01-30")
    ).toBe(true);
    // 番号に書いてある年度を先に見る
    const first = billNumberMatcher("令和元年度請願第35号");
    expect(first?.("令和元年度請願第35号", "2020-05-15")).toBe(true);
    expect(first?.("請願第35号", "2020-05-15")).toBe(false);
  });
  it("番号でない言葉は null", () => {
    expect(billNumberMatcher("給食費")).toBeNull();
    expect(billNumberMatcher("都市計画道路3号線")).toBeNull();
    expect(billNumberMatcher("12")).toBeNull();
  });
});
