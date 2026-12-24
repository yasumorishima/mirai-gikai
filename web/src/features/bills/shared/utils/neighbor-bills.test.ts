import { describe, expect, it } from "vitest";
import { findNeighborBills } from "./neighbor-bills";

const bills = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("findNeighborBills", () => {
  it("真ん中なら前と後ろを返す", () => {
    expect(findNeighborBills(bills, "b")).toEqual({
      previous: { id: "a" },
      next: { id: "c" },
      position: 2,
      total: 3,
    });
  });

  it("端では無い側が null", () => {
    expect(findNeighborBills(bills, "a")?.previous).toBeNull();
    expect(findNeighborBills(bills, "c")?.next).toBeNull();
  });

  it("一覧に無い・1 件だけなら null", () => {
    expect(findNeighborBills(bills, "x")).toBeNull();
    expect(findNeighborBills([{ id: "a" }], "a")).toBeNull();
  });
});
