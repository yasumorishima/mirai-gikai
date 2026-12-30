import { describe, expect, it } from "vitest";
import { orderSameDayBills } from "./order-same-day-bills";

const bill = (
  id: string,
  bill_number: string | null,
  published_at: string | null = "2026-09-08",
  status_order = 0
) => ({ id, bill_number, published_at, status_order });
const ids = (bills: { id: string }[]) => bills.map((b) => b.id);

describe("orderSameDayBills", () => {
  it("同じ日の中は、番号を数として見て並べる", () => {
    const bills = [
      bill("a", "市第10号議案"),
      bill("b", "市第2号議案"),
      bill("c", "市報第1号"),
    ];
    expect(ids(orderSameDayBills(bills))).toEqual(["b", "a", "c"]);
  });

  it("もとの並びが違っても、同じ結果になる", () => {
    const bills = [
      bill("a", null),
      bill("b", "市第3号議案"),
      bill("c", null),
      bill("d", "市第3号議案"),
    ];
    expect(ids(orderSameDayBills(bills))).toEqual(["b", "d", "a", "c"]);
    expect(ids(orderSameDayBills([...bills].reverse()))).toEqual([
      "b",
      "d",
      "a",
      "c",
    ]);
  });

  it("日どうし・状態どうしの順番は、もとのまま", () => {
    const bills = [
      bill("new2", "市第20号議案", "2026-09-24"),
      bill("new1", "市第9号議案", "2026-09-24"),
      bill("old", "市第1号議案", "2026-09-08"),
      bill("rejected", "請願第1号", "2026-09-24", 2),
      bill("undated", "請願第2号", null, 2),
    ];
    expect(ids(orderSameDayBills(bills))).toEqual([
      "new1",
      "new2",
      "old",
      "rejected",
      "undated",
    ]);
  });

  it("もとの配列は変えない", () => {
    const bills = [bill("a", "市第2号議案"), bill("b", "市第1号議案")];
    orderSameDayBills(bills);
    expect(ids(bills)).toEqual(["a", "b"]);
  });
});
