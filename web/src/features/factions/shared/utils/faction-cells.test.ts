import { describe, expect, it } from "vitest";
import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import { buildFactionCells, cellPaths } from "./faction-cells";

const vote = (
  factions: [name: string, yes: number, no: number][],
  rest: Partial<BillVote> = {}
): BillVote => ({
  motion: "main",
  proposers: null,
  result: "原案可決",
  committeeReport: null,
  factions: factions.map(([name, yes, no]) => ({
    abbr: name[0],
    name,
    for: yes,
    against: no,
    absent: 0,
    excluded: 0,
  })),
  date: "2026-12-15",
  sourceUrl: "",
  ...rest,
});

describe("buildFactionCells", () => {
  it("どの会派も同じ位置に同じ採決を置く（いなかった回や欠席は -）", () => {
    const cells = buildFactionCells([
      vote([
        ["甲横浜市会議員団", 30, 0],
        ["乙", 0, 5],
      ]),
      vote([
        ["甲横浜市会議員団", 0, 30],
        ["乙", 5, 0],
        ["丙", 0, 0],
      ]),
      vote([
        ["甲横浜市会議員団", 30, 0],
        ["乙", 3, 2],
        ["丙", 1, 0],
      ]),
    ]);
    expect(Object.fromEntries(cells)).toEqual({
      甲: "sss",
      乙: "oop",
      丙: "--s",
    });
  });
});

describe("cellPaths", () => {
  it("段の数だけ高くし、違う側だけを塗る", () => {
    const { fill, line, width, height } = cellPaths("oss", 2);
    expect([width, height]).toEqual([28, 28]);
    expect(line.match(/M/g)).toHaveLength(3);
    expect(fill).toBe("M1 1h11v11h-11z");
  });

  it("半分だけ塗る印と、小さな点も描く", () => {
    expect(cellPaths("p", 2)).toMatchObject({
      line: "M1 1h11v11h-11z",
      fill: "M1 1v11h11z",
    });
    expect(cellPaths("-", 2)).toMatchObject({ line: "", fill: "M5 5h3v3h-3z" });
  });
});
