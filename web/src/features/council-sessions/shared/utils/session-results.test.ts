import { describe, expect, it } from "vitest";
import {
  resultBarWidth,
  sessionResultsLead,
  sessionVotesNote,
} from "./session-results";

const result = { total: 70, results: [], voted: 65, split: 20 };

describe("resultBarWidth", () => {
  it("いちばん多い結果を 70%、少ないものも 2% より短くしない", () => {
    expect(resultBarWidth(57, 57)).toBe(70);
    expect(resultBarWidth(1, 57)).toBe(2);
    expect(resultBarWidth(0, 57)).toBe(0);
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
  it("賛否の分かる議案があれば数を書き、無ければ null", () => {
    expect(sessionVotesNote(result)).toBe(
      "会派ごとの賛否が分かる65件のうち、全会一致でなかった議案は20件です。"
    );
    expect(sessionVotesNote({ ...result, voted: 0, split: 0 })).toBeNull();
  });
});
