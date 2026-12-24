import { describe, expect, it } from "vitest";
import type { BillWithContent } from "../types";
import { billCardKey } from "./bill-card-key";

const bill = (id: string, title?: string, summary?: string) =>
  ({
    id,
    bill_content: title === undefined ? undefined : { title, summary },
  }) as Pick<BillWithContent, "id" | "bill_content">;

describe("billCardKey", () => {
  it("同じ文なら同じ key になる（むだに作り直さない）", () => {
    expect(billCardKey(bill("a", "題名", "要約"))).toBe(
      billCardKey(bill("a", "題名", "要約"))
    );
  });

  it("題名か要約が変わったら別の key になる", () => {
    const base = billCardKey(bill("a", "題名", "要約"));
    expect(billCardKey(bill("a", "くわしい題名", "要約"))).not.toBe(base);
    expect(billCardKey(bill("a", "題名", "くわしい要約"))).not.toBe(base);
  });

  it("文が同じでも議案が違えば別の key になる", () => {
    expect(billCardKey(bill("a", "題名", "要約"))).not.toBe(
      billCardKey(bill("b", "題名", "要約"))
    );
  });

  it("要約の無い議案でも key を作れる", () => {
    expect(billCardKey(bill("a"))).toContain("a");
  });
});
