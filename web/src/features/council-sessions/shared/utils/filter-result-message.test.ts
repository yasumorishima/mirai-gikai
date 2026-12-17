import { describe, expect, it } from "vitest";
import { filterResultMessage } from "./filter-result-message";

describe("filterResultMessage", () => {
  it("議案だけのときは件数", () => {
    expect(filterResultMessage(12, 0)).toBe("12件の議案");
  });

  it("これから掲載される議案もあれば添える", () => {
    expect(filterResultMessage(3, 2)).toBe(
      "3件の議案（ほかに、これから掲載される議案 2件）"
    );
  });

  it("これから掲載される議案だけのとき", () => {
    expect(filterResultMessage(0, 4)).toBe(
      "これから掲載される議案が 4件あります"
    );
  });

  it("1 件も無いとき", () => {
    expect(filterResultMessage(0, 0)).toBe("該当する議案がありません");
  });
});
