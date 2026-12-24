import { describe, expect, it } from "vitest";
import { describeSearch, findSearchCandidates } from "./search-candidates";

/** 言葉 → 当たる議案。どの言葉で探したかも残す */
function fakeFinder(hits: Record<string, string[]>) {
  const asked: string[] = [];
  const find = async (word: string) => {
    asked.push(word);
    return (hits[word] ?? []).map((id) => ({ id }));
  };
  return { find, asked };
}

const search = async (
  terms: string[],
  titleHits: Record<string, string[]>,
  bodyHits: Record<string, string[]> = {}
) => {
  const title = fakeFinder(titleHits);
  const body = fakeFinder(bodyHits);
  const { candidates, ...rest } = await findSearchCandidates(terms, {
    byTitle: title.find,
    byBody: body.find,
  });
  return { ids: candidates.map((c) => c.id), ...rest, bodyAsked: body.asked };
};

describe("findSearchCandidates", () => {
  it("打たれた言葉が題にあれば、本文は見ない", async () => {
    expect(
      await search(
        ["保育園"],
        { 保育園: ["a"], 保育所: ["b"] },
        { 保育園: ["z"] }
      )
    ).toEqual({
      ids: ["a", "b"],
      alsoFound: ["保育所"],
      inBody: false,
      typedFound: true,
      bodyAsked: [],
    });
  });

  it("ほかの書き方だけが題にあるときは、打たれた言葉で本文も見る", async () => {
    expect(
      await search(
        ["母子家庭"],
        { ひとり親: ["a"] },
        { 母子家庭: ["b"], ひとり親: ["z"] }
      )
    ).toEqual({
      ids: ["b", "a"],
      alsoFound: ["ひとり親"],
      inBody: true,
      typedFound: false,
      bodyAsked: ["母子家庭"],
    });
  });

  it("それでも無ければ、ほかの書き方でも本文を見る", async () => {
    expect(await search(["粗大ゴミ"], {}, { 粗大ごみ: ["a"] })).toEqual({
      ids: ["a"],
      alsoFound: ["粗大ごみ"],
      inBody: true,
      typedFound: false,
      bodyAsked: ["粗大ゴミ", "粗大ごみ"],
    });
  });

  it("語が複数なら、題と本文に分かれていてもよい", async () => {
    const result = await search(
      ["公園", "難聴"],
      { 公園: ["a", "b"] },
      { 難聴: ["b"] }
    );
    expect(result.ids).toEqual(["b"]);
    expect(result.inBody).toBe(true);
  });

  it("どこにも無ければ空", async () => {
    const result = await search(["あああ"], {});
    expect(result.ids).toEqual([]);
    expect(result.inBody).toBe(false);
  });

  it("語が無ければ探さない", async () => {
    const result = await search([], {});
    expect(result.ids).toEqual([]);
    expect(result.bodyAsked).toEqual([]);
  });
});

describe("describeSearch", () => {
  const base = { alsoFound: [], inBody: false, typedFound: true };

  it("打たれた言葉だけで見つかったら、何も言わない", () => {
    expect(describeSearch("公園", base)).toBeNull();
  });

  it("ほかの書き方も足したとき", () => {
    expect(describeSearch("保育園", { ...base, alsoFound: ["保育所"] })).toBe(
      "「保育所」が入った議案も、合わせて出しています。"
    );
  });

  it("打たれた言葉では見つからなかったとき", () => {
    const none = { ...base, typedFound: false };
    expect(describeSearch("ゴミ", { ...none, alsoFound: ["ごみ"] })).toBe(
      "題や短い説明では「ゴミ」が見つからなかったので、「ごみ」が入った議案を出しています。"
    );
    expect(describeSearch("難聴", { ...none, inBody: true })).toBe(
      "題や短い説明では「難聴」が見つからなかったので、説明の本文で見つかった議案を出しています。"
    );
    expect(
      describeSearch("母子家庭", {
        ...none,
        alsoFound: ["ひとり親"],
        inBody: true,
      })
    ).toBe(
      "題や短い説明では「母子家庭」が見つからなかったので、説明の本文で見つかった議案と、「ひとり親」が入った議案を出しています。"
    );
    expect(describeSearch("あああ", none)).toBeNull();
  });
});
