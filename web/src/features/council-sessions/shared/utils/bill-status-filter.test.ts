import { describe, expect, it } from "vitest";
import type {
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";
import {
  filterBillsByStatus,
  filterByResult,
  filterComingSoonByStatus,
  hasOpposedBills,
} from "./bill-status-filter";

function bill(
  id: string,
  status: BillWithContent["status"],
  note: string | null = null
): BillWithContent {
  return { id, status, opposition_note: note, tags: [] } as never;
}

const bills = [
  bill("a", "approved"),
  bill("b", "approved", "反対した会派：日本共産党"),
  bill("c", "rejected", "採択を求めた会派：日本共産党"),
  bill("d", "reported"),
];

describe("filterByResult", () => {
  it("結果の言葉が同じ議案だけにする（まとめに無い議案は入れない）", () => {
    const labels = { a: "可決", b: "同意", c: "不採択" };
    expect(filterByResult(bills, labels, "可決").map((b) => b.id)).toEqual([
      "a",
    ]);
    expect(filterByResult(bills, labels, "認定")).toEqual([]);
  });
});

describe("filterBillsByStatus", () => {
  it("賛否が分かれた議案は、一行が付いた議案だけ（可決も不採択も）", () => {
    expect(filterBillsByStatus(bills, "opposed").map((b) => b.id)).toEqual([
      "b",
      "c",
    ]);
  });

  it("ほかの絞り込みは今までどおり", () => {
    expect(filterBillsByStatus(bills, "approved").map((b) => b.id)).toEqual([
      "a",
      "b",
    ]);
    expect(filterBillsByStatus(bills, "other").map((b) => b.id)).toEqual(["d"]);
    expect(filterBillsByStatus(bills, "all")).toHaveLength(4);
  });
});

describe("filterComingSoonByStatus", () => {
  it("要約がまだの議案は、賛否が分かれた議案の絞り込みには入れない", () => {
    const soon = [{ status: "approved" }] as ComingSoonBill[];
    expect(filterComingSoonByStatus(soon, "opposed")).toEqual([]);
    expect(filterComingSoonByStatus(soon, "all")).toHaveLength(1);
  });
});

describe("hasOpposedBills", () => {
  it("一行の付いた議案があれば true", () => {
    expect(hasOpposedBills(bills)).toBe(true);
    expect(hasOpposedBills([bill("a", "approved")])).toBe(false);
  });
});
