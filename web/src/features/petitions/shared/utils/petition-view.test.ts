import { describe, expect, it } from "vitest";
import {
  countResults,
  groupPetitionsByYear,
  type Petition,
} from "./petition-view";

const petition = (
  id: string,
  startDate: string,
  result: string,
  number = 1
): Petition => ({
  id,
  bill_number: `請願第${number}号`,
  sessionName: "",
  startDate,
  tags: [],
  result,
});

const PETITIONS = [
  petition("a", "2025-02-01", "不採択"),
  petition("b", "2026-02-01", "不採択", 10),
  petition("c", "2026-02-01", "採択", 9),
  petition("d", "2026-11-01", "取り下げ"),
];

describe("countResults", () => {
  it("採択・不採択を先に数え、0 件の結果は出さない", () => {
    expect(countResults(PETITIONS)).toEqual([
      { label: "採択", count: 1 },
      { label: "不採択", count: 2 },
      { label: "取り下げ", count: 1 },
    ]);
    expect(countResults([PETITIONS[0]])).toEqual([
      { label: "不採択", count: 1 },
    ]);
  });
});

describe("groupPetitionsByYear", () => {
  it("新しい年・新しい回が先で、同じ回は番号の順", () => {
    const groups = groupPetitionsByYear(PETITIONS);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025]);
    expect(groups[0].petitions.map((p) => p.id)).toEqual(["d", "c", "b"]);
  });

  it("畳んだままでも結果の内訳が分かる", () => {
    expect(groupPetitionsByYear(PETITIONS)[0].gist).toBe(
      "採択1件・不採択1件・取り下げ1件"
    );
  });
});
