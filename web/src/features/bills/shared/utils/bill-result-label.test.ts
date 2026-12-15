import { describe, expect, it } from "vitest";
import { getRejectedResultLabel } from "./bill-result-label";

describe("getRejectedResultLabel", () => {
  it("撤回した議案は「撤回」（否決ではない）", () => {
    expect(
      getRejectedResultLabel({
        status: "rejected",
        status_note: "撤回",
        bill_number: "市第81号議案",
      })
    ).toBe("撤回");
  });

  it("取り下げも原文どおり", () => {
    expect(
      getRejectedResultLabel({
        status: "rejected",
        status_note: "取り下げ",
        bill_number: "請願第3号",
      })
    ).toBe("取り下げ");
  });

  it("請願・陳情は「不採択」（年度の付いた番号も）", () => {
    for (const bill_number of [
      "請願第12号",
      "令和6年度請願第24号",
      "陳情第1号",
    ]) {
      expect(
        getRejectedResultLabel({
          status: "rejected",
          status_note: null,
          bill_number,
        })
      ).toBe("不採択");
    }
  });

  it("議案の否決や、否決でない結果は null（今までの言葉）", () => {
    expect(
      getRejectedResultLabel({
        status: "rejected",
        status_note: null,
        bill_number: "市第1号議案",
      })
    ).toBeNull();
    expect(
      getRejectedResultLabel({
        status: "approved",
        status_note: "撤回",
        bill_number: "請願第1号",
      })
    ).toBeNull();
  });

  it("修正の動議の結果だけが残っている議案は、否決のまま", () => {
    expect(
      getRejectedResultLabel({
        status: "rejected",
        status_note: "修正の動議（架空君ほか3名）：否決",
        bill_number: "市第2号議案",
      })
    ).toBeNull();
  });

  it("修正の動議が撤回されただけなら、議案は否決のまま（継続した会期の分が付いていても）", () => {
    expect(
      getRejectedResultLabel({
        status: "rejected",
        status_note: "継続審査／修正の動議（架空君ほか3名）：撤回",
        bill_number: "市第2号議案",
      })
    ).toBeNull();
    expect(
      getRejectedResultLabel({
        status: "rejected",
        status_note: "継続審査／撤回",
        bill_number: "市第2号議案",
      })
    ).toBe("撤回");
  });
});
