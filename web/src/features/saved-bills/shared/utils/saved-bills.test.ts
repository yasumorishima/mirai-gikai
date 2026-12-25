import { describe, expect, it } from "vitest";
import {
  addRecentBill,
  MAX_RECENT_BILLS,
  MAX_SAVED_BILLS,
  parseSavedBills,
  type SavedBill,
  toggleSavedBill,
} from "./saved-bills";

const bill = (n: number) => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  title: `議案${n}`,
  session: "令和8年第4回定例会",
});

describe("parseSavedBills", () => {
  it("保存した形をそのまま読む", () => {
    expect(parseSavedBills(JSON.stringify([bill(1), bill(2)]))).toEqual([
      bill(1),
      bill(2),
    ]);
  });

  it("空・こわれた値・違う形は捨てる", () => {
    expect(parseSavedBills(null)).toEqual([]);
    expect(parseSavedBills("{")).toEqual([]);
    expect(parseSavedBills("{}")).toEqual([]);
    expect(
      parseSavedBills(
        JSON.stringify([null, { ...bill(1), id: "../x" }, { id: 1 }, bill(3)])
      )
    ).toEqual([bill(3)]);
  });
});

describe("toggleSavedBill", () => {
  it("新しいものを先頭に足し、もう一度で外す", () => {
    const added = toggleSavedBill([bill(1)], bill(2));
    expect(added).toEqual([bill(2), bill(1)]);
    expect(toggleSavedBill(added, bill(2))).toEqual([bill(1)]);
  });

  it("上限を超えたら、古いものから外す", () => {
    const full = Array.from({ length: MAX_SAVED_BILLS }, (_, i) => bill(i));
    const next = toggleSavedBill(full, bill(999));
    expect(next).toHaveLength(MAX_SAVED_BILLS);
    expect(next[0]).toEqual(bill(999));
    expect(next).not.toContainEqual(bill(MAX_SAVED_BILLS - 1));
  });
});

describe("addRecentBill", () => {
  it("見た順に並べ、もう一度見たら先頭へ移す", () => {
    const seen = [bill(1), bill(2)].reduce(addRecentBill, [] as SavedBill[]);
    expect(seen).toEqual([bill(2), bill(1)]);
    expect(addRecentBill(seen, bill(1))).toEqual([bill(1), bill(2)]);
  });

  it("上限を超えたら、古いものから外す", () => {
    const full = Array.from({ length: MAX_RECENT_BILLS }, (_, i) => bill(i));
    const next = addRecentBill(full, bill(999));
    expect(next).toHaveLength(MAX_RECENT_BILLS);
    expect(next).not.toContainEqual(bill(MAX_RECENT_BILLS - 1));
  });
});
