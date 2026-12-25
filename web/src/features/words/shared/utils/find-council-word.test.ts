import { describe, expect, it } from "vitest";
import { COUNCIL_WORD_GROUPS } from "../data/council-words";
import {
  councilWordAnchor,
  findCouncilWord,
  WORDS_TO_EXPLAIN,
  wordsByKana,
  wordsGist,
} from "./find-council-word";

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

describe("wordsByKana", () => {
  it("全部の言葉が、どこかの行に 1 回だけ入る", () => {
    const listed = wordsByKana().flatMap((r) => r.words);
    expect(listed).toHaveLength(all.length);
    expect(new Set(listed).size).toBe(all.length);
  });

  it("濁る音・カタカナの読みも、清音の行に入る", () => {
    const rowOf = (word: string) =>
      wordsByKana().find((r) => r.words.some((w) => w.word === word))?.row;
    expect(rowOf("PFI")).toBe("は行");
    expect(rowOf("護岸")).toBe("か行");
    expect(rowOf("コミュニティハウス")).toBe("か行");
  });
});

describe("WORDS_TO_EXPLAIN", () => {
  it("議案によって意味が合わない言葉と、どの議案にも出る短い言葉は足さない", () => {
    const words = WORDS_TO_EXPLAIN.map((w) => w.word);
    expect(words).toEqual(expect.arrayContaining(["付託", "補正予算"]));
    for (const word of ["教育委員会", "利用料金", "予算", "条例"]) {
      expect(words).not.toContain(word);
    }
  });
});

describe("councilWordAnchor", () => {
  it("言葉ごとに違う id", () => {
    expect(new Set(all.map(councilWordAnchor)).size).toBe(all.length);
  });
});
