import { describe, expect, it } from "vitest";
import type { BillWithContent } from "../types";
import { getCompactBillTitle } from "./compact-bill-title";

type Input = Pick<BillWithContent, "name" | "bill_content">;

describe("getCompactBillTitle", () => {
  it("要約の題名があればそれを使う", () => {
    const bill = {
      name: "市第1号議案",
      bill_content: { title: "公園の料金を変える" },
    } as Input;
    expect(getCompactBillTitle(bill)).toBe("公園の料金を変える");
  });

  it("要約が無ければ議案の名前", () => {
    const bill = { name: "市第1号議案", bill_content: undefined } as Input;
    expect(getCompactBillTitle(bill)).toBe("市第1号議案");
  });

  it("要約の題名が空なら議案の名前", () => {
    const bill = {
      name: "市第1号議案",
      bill_content: { title: "" },
    } as Input;
    expect(getCompactBillTitle(bill)).toBe("市第1号議案");
  });
});
