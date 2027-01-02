// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BillStatusProgress } from "./bill-status-progress";

afterEach(cleanup);

const NEXT = { dateLabel: "2月15日（月）", daysLeft: 6 };

function textOf(props: Partial<Parameters<typeof BillStatusProgress>[0]>) {
  const { container } = render(
    <BillStatusProgress status="submitted" billName="条例の改正" {...props} />
  );
  return container.textContent;
}

describe("BillStatusProgress の、まだ決まっていないときの最後の段", () => {
  it("請願は採択・不採択、決算・人事・報告・諮問は結果、ほかは可決・否決", () => {
    expect(textOf({ billNumber: "請願第1号" })).toContain("採択\n/不採択");
    expect(textOf({ billNumber: "請願第1号" })).not.toContain("可決");
    expect(textOf({ billNumber: "市報第30号" })).not.toContain("可決");
    expect(textOf({ billNumber: "諮問市第1号" })).not.toContain("可決");
    expect(textOf({ billNumber: "決算市第1号" })).not.toContain("可決");
    expect(
      textOf({ billNumber: "市第9号議案", billName: "教育委員会委員の任命" })
    ).not.toContain("可決");
    expect(textOf({ billNumber: "市第5号議案" })).toContain("可決\n/否決");
  });

  it("決まったら、結果の言葉だけ", () => {
    const text = textOf({
      billNumber: "請願第1号",
      status: "rejected",
      resultLabel: "不採択",
    });
    expect(text).toContain("不採択");
    expect(text).not.toContain("/不採択");
  });
});

describe("BillStatusProgress の、まだ決まっていない議案の案内", () => {
  it("次の本会議の日を出す", () => {
    const text = textOf({ nextPlenary: NEXT });
    expect(text).toContain("結果は、市が公表したあとに載せます。");
    expect(text).toContain("次の本会議は2月15日（月）です。");
  });

  it("当日は「今日」と出し、次とは言わない", () => {
    const text = textOf({ nextPlenary: { ...NEXT, daysLeft: 0 } });
    expect(text).toContain("今日は本会議の日です。");
    expect(text).not.toContain("次の本会議");
  });

  it("日が分からなければ、日付の行は出さない", () => {
    const text = textOf({ nextPlenary: null });
    expect(text).toContain("結果は、市が公表したあとに載せます。");
    expect(text).not.toContain("本会議は");
  });

  it("決まった議案には出さない", () => {
    expect(textOf({ status: "approved", nextPlenary: NEXT })).not.toContain(
      "公表したあと"
    );
  });
});
