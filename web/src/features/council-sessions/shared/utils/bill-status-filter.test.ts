import { describe, expect, it } from "vitest";
import type {
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";
import {
  availableStatusFilters,
  filterBillsByStatus,
  filterByIds,
  filterComingSoonByStatus,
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

describe("filterByIds", () => {
  it("id の合う議案だけを、元の順で返す", () => {
    expect(filterByIds(bills, ["c", "a", "無い"]).map((b) => b.id)).toEqual([
      "a",
      "c",
    ]);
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

describe("結果のまとまり", () => {
  it("まだ決まっていない議案は「結果待ち」に入り、報告の了承には入らない", () => {
    const list = [
      bill("a", "submitted"),
      bill("b", "in_committee"),
      bill("c", "plenary_session"),
      bill("d", "preparing"),
      bill("e", "reported"),
    ];
    expect(filterBillsByStatus(list, "pending")).toHaveLength(4);
    expect(filterBillsByStatus(list, "other").map((b) => b.id)).toEqual(["e"]);
  });

  it("請願の採択・趣旨採択は可決の側に入る", () => {
    const list = [bill("a", "adopted"), bill("b", "partially_adopted")];
    expect(filterBillsByStatus(list, "approved")).toHaveLength(2);
    expect(filterBillsByStatus(list, "other")).toEqual([]);
  });
});

describe("availableStatusFilters", () => {
  const keys = (...args: Parameters<typeof availableStatusFilters>) =>
    availableStatusFilters(...args).map((f) => f.key);

  it("1 件も無いものは出さない", () => {
    expect(keys(bills, [])).toEqual([
      "all",
      "approved",
      "rejected",
      "opposed",
      "other",
    ]);
    expect(keys([bill("a", "approved"), bill("b", "submitted")], [])).toEqual([
      "all",
      "pending",
      "approved",
    ]);
  });

  it("ボタンに添える件数は、押したあとに出る数と同じ", () => {
    for (const { key, count } of availableStatusFilters(bills, [])) {
      expect(count).toBe(filterBillsByStatus(bills, key).length);
    }
  });

  it("全部が同じまとまりなら、ボタンを出さない", () => {
    expect(keys([bill("a", "submitted"), bill("b", "submitted")], [])).toEqual(
      []
    );
    expect(keys([], [])).toEqual([]);
  });

  it("要約がまだの議案も数える", () => {
    const soon = [{ status: "submitted" }] as ComingSoonBill[];
    expect(keys([bill("a", "approved")], soon)).toEqual([
      "all",
      "pending",
      "approved",
    ]);
  });
});
