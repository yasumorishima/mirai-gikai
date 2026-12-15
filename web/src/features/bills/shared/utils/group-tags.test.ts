import { describe, expect, it } from "vitest";
import { groupTagsByBillId, sortTagsByPriority } from "./group-tags";

type BillTag = {
  bill_id: string;
  tags: { id: string; label: string } | null;
};

describe("groupTagsByBillId", () => {
  it("空配列のとき空のMapを返す", () => {
    const result = groupTagsByBillId([]);
    expect(result.size).toBe(0);
  });

  it("tags=null のエントリはスキップする", () => {
    const input: BillTag[] = [{ bill_id: "bill-1", tags: null }];
    const result = groupTagsByBillId(input);
    expect(result.size).toBe(0);
  });

  it("単一のbill_idに複数タグをグループ化する（順の値が無ければ名前順）", () => {
    const input: BillTag[] = [
      { bill_id: "bill-1", tags: { id: "t1", label: "経済" } },
      { bill_id: "bill-1", tags: { id: "t2", label: "外交" } },
    ];
    const result = groupTagsByBillId(input);
    expect(result.size).toBe(1);
    expect(result.get("bill-1")).toEqual([
      { id: "t2", label: "外交" },
      { id: "t1", label: "経済" },
    ]);
  });

  it("複数のbill_idに対してそれぞれタグをグループ化する", () => {
    const input: BillTag[] = [
      { bill_id: "bill-1", tags: { id: "t1", label: "経済" } },
      { bill_id: "bill-2", tags: { id: "t2", label: "外交" } },
      { bill_id: "bill-1", tags: { id: "t3", label: "福祉" } },
    ];
    const result = groupTagsByBillId(input);
    expect(result.size).toBe(2);
    expect(result.get("bill-1")).toEqual([
      { id: "t1", label: "経済" },
      { id: "t3", label: "福祉" },
    ]);
    expect(result.get("bill-2")).toEqual([{ id: "t2", label: "外交" }]);
  });

  it("tags=null が混在していても有効なタグだけグループ化する", () => {
    const input: BillTag[] = [
      { bill_id: "bill-1", tags: { id: "t1", label: "経済" } },
      { bill_id: "bill-1", tags: null },
      { bill_id: "bill-2", tags: null },
      { bill_id: "bill-2", tags: { id: "t2", label: "外交" } },
    ];
    const result = groupTagsByBillId(input);
    expect(result.size).toBe(2);
    expect(result.get("bill-1")).toEqual([{ id: "t1", label: "経済" }]);
    expect(result.get("bill-2")).toEqual([{ id: "t2", label: "外交" }]);
  });
});

describe("sortTagsByPriority", () => {
  it("テーマのボタンの順に並べ、順の無いものは後ろ・同じなら名前順。返すのは id と label だけ", () => {
    expect(
      sortTagsByPriority([
        { id: "t3", label: "予算・税・料金", featured_priority: null },
        null,
        { id: "t2", label: "環境・ごみ・公園", featured_priority: 6 },
        { id: "t1", label: "子育て・教育", featured_priority: 1 },
      ])
    ).toEqual([
      { id: "t1", label: "子育て・教育" },
      { id: "t2", label: "環境・ごみ・公園" },
      { id: "t3", label: "予算・税・料金" },
    ]);
  });

  it("順の値が同じなら名前順", () => {
    expect(
      sortTagsByPriority([
        { id: "k", label: "交通", featured_priority: 3 },
        { id: "b", label: "防災・防犯", featured_priority: 3 },
      ]).map((t) => t.id)
    ).toEqual(
      ["交通", "防災・防犯"]
        .sort((a, b) => a.localeCompare(b, "ja"))
        .map((l) => (l === "交通" ? "k" : "b"))
    );
  });

  it("groupTagsByBillId も議案ごとに同じ順にする（読んだ順に左右されない）", () => {
    const a = { id: "a", label: "交通", featured_priority: 5 };
    const b = { id: "b", label: "福祉・医療", featured_priority: 2 };
    const one = groupTagsByBillId([
      { bill_id: "x", tags: a },
      { bill_id: "x", tags: b },
    ]);
    const other = groupTagsByBillId([
      { bill_id: "x", tags: b },
      { bill_id: "x", tags: a },
    ]);
    expect(one.get("x")).toEqual(other.get("x"));
    expect(one.get("x")?.map((t) => t.id)).toEqual(["b", "a"]);
  });
});
