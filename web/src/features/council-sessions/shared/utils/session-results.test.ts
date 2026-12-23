import { describe, expect, it } from "vitest";
import {
  isResultListed,
  resultLabelsOf,
  resultMarks,
  sessionResultsHint,
  sessionResultsLead,
  sessionVotesNote,
} from "./session-results";

const result = { total: 70, results: [], voted: 65, split: 20 };

describe("resultLabelsOf", () => {
  it("議案の id から結果の言葉を引けるようにする", () => {
    expect(
      resultLabelsOf({
        ...result,
        results: [
          { label: "可決", count: 2, split: 1, bills: ["a", "b"] },
          { label: "不採択", count: 1, split: 0, bills: ["c"] },
        ],
      })
    ).toEqual({ a: "可決", b: "可決", c: "不採択" });
  });
});

describe("resultMarks", () => {
  it("議案の数だけ印を作り、全会一致でなかった分を後ろにまとめる", () => {
    expect(resultMarks({ count: 4, split: 1 }).map((m) => m.split)).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect(resultMarks({ count: 2, split: 2 }).every((m) => m.split)).toBe(
      true
    );
  });
});

describe("sessionResultsLead", () => {
  it("要約がまだの議案があるときだけ、それも数えていると書く", () => {
    expect(sessionResultsLead(result, true)).toContain(
      "要約がまだの議案も数えています"
    );
    expect(sessionResultsLead(result, false)).toBe(
      "70件の議案の結果です（市会のページの言葉のまま）。"
    );
  });
});

describe("sessionVotesNote", () => {
  it("賛否の分かる議案があれば数を書き、無い回は分からないと書く", () => {
    expect(sessionVotesNote(result)).toBe(
      "会派ごとの賛否が分かる65件のうち、全会一致でなかった議案は20件です。"
    );
    expect(sessionVotesNote({ ...result, voted: 0, split: 0 })).toContain(
      "全会一致だったかどうかは示していません"
    );
  });
});

describe("isResultListed / sessionResultsHint", () => {
  const rows = [
    { label: "可決", count: 2, split: 0, bills: ["a", "b"] },
    { label: "不採択", count: 1, split: 0, bills: ["c"] },
  ];
  const r = { ...result, results: rows };

  it("全部出ている回は、押すとどうなるかだけを書く", () => {
    expect(sessionResultsHint(r, new Set(["a", "b", "c"]))).toBe(
      "結果を押すと、その議案だけを下に出します。"
    );
  });

  it("一部だけ出ている回は、出ない議案があると添え、1 件も無い行は押せない", () => {
    const listed = new Set(["a"]);
    expect(sessionResultsHint(r, listed)).toContain("下には出ません");
    expect(rows.map((row) => isResultListed(row, listed))).toEqual([
      true,
      false,
    ]);
  });

  it("1 件も出ていない回は、押す案内を書かない", () => {
    expect(sessionResultsHint(r, new Set())).toBeNull();
  });
});
