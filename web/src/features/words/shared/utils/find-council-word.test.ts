import { describe, expect, it } from "vitest";
import { COUNCIL_WORD_GROUPS } from "../data/council-words";
import { findCouncilWord, wordsGist } from "./find-council-word";

const all = COUNCIL_WORD_GROUPS.flatMap((g) => g.words);

describe("findCouncilWord", () => {
  it("言葉そのもの・別の書き方・全角でも見つかる", () => {
    expect(findCouncilWord("専決処分")?.word).toBe("専決処分");
    expect(findCouncilWord("ＮＰＯ")?.word).toBe("NPO法人");
    expect(findCouncilWord(" pfi ")?.word).toBe("PFI");
  });

  it("載せていない言葉・一部だけの言葉は null", () => {
    expect(findCouncilWord("宿泊税")).toBeNull();
    expect(findCouncilWord("専決")).toBeNull();
  });
});

describe("COUNCIL_WORD_GROUPS", () => {
  it("同じ言葉を 2 回載せない（別の書き方もふくめて）", () => {
    const names = all.flatMap((w) => [w.word, ...(w.aliases ?? [])]);
    expect(new Set(names).size).toBe(names.length);
  });

  it("漢字の入る言葉には読み方を付け、説明は文で終える", () => {
    for (const { word, kana, text } of all) {
      if (/\p{Script=Han}/u.test(word)) expect(kana, word).toBeTruthy();
      expect(text.endsWith("。"), word).toBe(true);
    }
  });
});

describe("wordsGist", () => {
  const words = ["あ", "い", "う", "え"].map((word) => ({ word, text: "" }));

  it("初めの 3 つと数を書く", () => {
    expect(wordsGist(words)).toBe("あ、い、うなど4語");
    expect(wordsGist(words.slice(0, 2))).toBe("あ、いの2語");
  });
});
