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
