import { describe, expect, it } from "vitest";
import { getResultLabel } from "./bill-result-label";

describe("getResultLabel", () => {
  it("撤回した議案は「撤回」（否決ではない）", () => {
    expect(
      getResultLabel({
        status: "rejected",
        status_note: "撤回",
        bill_number: "市第81号議案",
      })
    ).toBe("撤回");
  });

  it("取り下げも原文どおり", () => {
    expect(
      getResultLabel({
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
        getResultLabel({
          status: "rejected",
          status_note: null,
          bill_number,
        })
      ).toBe("不採択");
    }
  });

  it("議案の否決や、否決でない結果は null（今までの言葉）", () => {
    expect(
      getResultLabel({
        status: "rejected",
        status_note: null,
        bill_number: "市第1号議案",
      })
    ).toBeNull();
    expect(
      getResultLabel({
        status: "approved",
        status_note: "撤回",
        bill_number: "請願第1号",
      })
    ).toBeNull();
  });

  it("修正の動議の結果だけが残っている議案は、否決のまま", () => {
    expect(
      getResultLabel({
        status: "rejected",
        status_note: "修正の動議（架空君ほか3名）：否決",
        bill_number: "市第2号議案",
      })
    ).toBeNull();
  });

  it("修正の動議が撤回されただけなら、議案は否決のまま（継続した会期の分が付いていても）", () => {
    expect(
      getResultLabel({
        status: "rejected",
        status_note: "継続審査／修正の動議（架空君ほか3名）：撤回",
        bill_number: "市第2号議案",
      })
    ).toBeNull();
    expect(
      getResultLabel({
        status: "rejected",
        status_note: "継続審査／撤回",
        bill_number: "市第2号議案",
      })
    ).toBe("撤回");
  });

  it("諮問への「異議のない旨答申」は「異議なしと答申」（可決ではない）", () => {
    for (const status_note of [
      "異議のない旨答申",
      "継続審査／異議のない旨答申",
    ]) {
      expect(
        getResultLabel({
          status: "approved",
          status_note,
          bill_number: "諮問市第1号",
        })
      ).toBe("異議なしと答申");
    }
  });

  it("認定・同意・承認・追認は、市のページの言葉のまま", () => {
    for (const result of ["認定", "同意", "承認", "追認"]) {
      for (const status_note of [
        result,
        `継続審査／${result}`,
        `附帯意見を付し${result}`,
      ]) {
        expect(
          getResultLabel({
            status: "approved",
            status_note,
            bill_number: "市第1号議案",
          })
        ).toBe(result);
      }
    }
  });

  it("可決の議案は、備考があっても null（今までの「可決」）", () => {
    for (const status_note of [
      null,
      "附帯意見を付し可決",
      "修正の動議（架空君ほか3名）：同意",
    ]) {
      expect(
        getResultLabel({
          status: "approved",
          status_note,
          bill_number: "市第1号議案",
        })
      ).toBeNull();
    }
  });
});
