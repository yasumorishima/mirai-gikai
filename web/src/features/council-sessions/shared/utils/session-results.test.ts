import { describe, expect, it } from "vitest";
import {
  halfWidthRows,
  isResultListed,
  resultMarks,
  sessionResultsGist,
  sessionResultsHint,
  sessionResultsLead,
  sessionVotesNote,
} from "./session-results";

const result = { total: 70, results: [], voted: 65, split: 20 };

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

describe("halfWidthRows", () => {
  const rows = (...items: [string, number][]) =>
    items.map(([label, count]) => ({ label, count }));

  it("短い結果が 2 つ続くときだけ、半分の幅で並べる", () => {
    expect(
      halfWidthRows(rows(["可決", 57], ["不採択", 6], ["了承", 4]))
    ).toEqual([false, true, true]);
  });

  it("名前の長い結果は幅いっぱいにする", () => {
    expect(
      halfWidthRows(rows(["異議のない旨答申", 1], ["撤回", 1], ["採択", 1]))
    ).toEqual([false, true, true]);
  });

  it("並ぶ相手がいない結果は幅いっぱいにする", () => {
    expect(halfWidthRows(rows(["同意", 3], ["了承", 2], ["撤回", 1]))).toEqual([
      true,
      true,
      false,
    ]);
    expect(halfWidthRows([])).toEqual([]);
  });
});

describe("sessionResultsLead", () => {
  it("要約がまだの議案があるときだけ、それも数えていると書く", () => {
    expect(sessionResultsLead(result, true)).toContain(
      "要約がまだの議案も数えています"
    );
    expect(sessionResultsLead(result, false)).toBe(
      "70件の結果です（言葉は市会のページのまま）。"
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

describe("sessionResultsGist", () => {
  const row = (label: string, count: number) => ({
    label,
    count,
    split: 0,
    bills: [],
  });

  it("多い結果を 2 つまで書き、ほかにもあれば「など」を付ける", () => {
    const results = [row("可決", 57), row("不採択", 6), row("撤回", 1)];
    expect(sessionResultsGist({ ...result, results })).toContain(
      "可決57件、不採択6件など。"
    );
    expect(
      sessionResultsGist({ ...result, results: results.slice(0, 1) })
    ).toContain("可決57件。");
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
      "結果を押すと、上の一覧がその議案だけになります。"
    );
  });

  it("一部だけ出ている回は、出ない議案があると添え、1 件も無い行は押せない", () => {
    const listed = new Set(["a"]);
    expect(sessionResultsHint(r, listed)).toContain("一覧には出ません");
    expect(rows.map((row) => isResultListed(row, listed))).toEqual([
      true,
      false,
    ]);
  });

  it("1 件も出ていない回は、押す案内を書かない", () => {
    expect(sessionResultsHint(r, new Set())).toBeNull();
  });
});
