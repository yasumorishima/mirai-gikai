import { describe, expect, it } from "vitest";
import {
  describeSearch,
  describeSplitSearch,
  FEW_TITLE_HITS,
  findSearchCandidates,
} from "./search-candidates";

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
  const { candidates, bodyOnly, ...rest } = await findSearchCandidates(terms, {
    byTitle: title.find,
    byBody: body.find,
  });
  return {
    ids: candidates.map((c) => c.id),
    bodyOnly: bodyOnly.map((c) => c.id),
    ...rest,
    bodyAsked: body.asked,
  };
};

describe("findSearchCandidates", () => {
  it("題で十分に見つかれば、本文は見ない", async () => {
    const many = Array.from({ length: FEW_TITLE_HITS }, (_, i) => `t${i}`);
    expect(
      await search(["公園"], { 公園: many }, { 公園: ["z"] })
    ).toMatchObject({ ids: many, bodyOnly: [], bodyAsked: [] });
  });

  it("題で少ししか見つからなければ、本文にだけ出てくる議案も分けて足す", async () => {
    expect(
      await search(
        ["保育園"],
        { 保育園: ["a"], 保育所: ["b"] },
        { 保育園: ["a", "b", "z"], 保育所: ["y"] }
      )
    ).toEqual({
      ids: ["a", "b"],
      bodyOnly: ["z"],
      alsoFound: ["保育所"],
      inBody: false,
      typedFound: true,
      bodyAsked: ["保育園"],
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
      bodyOnly: [],
      alsoFound: ["ひとり親"],
      inBody: true,
      typedFound: false,
      bodyAsked: ["母子家庭"],
    });
  });

  it("それでも無ければ、ほかの書き方でも本文を見る", async () => {
    expect(await search(["粗大ゴミ"], {}, { 粗大ごみ: ["a"] })).toEqual({
      ids: ["a"],
      bodyOnly: [],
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

describe("describeSplitSearch", () => {
  it("分けた言葉と、ほかの書き方を伝える", () => {
    expect(
      describeSplitSearch("保育園の料金", ["保育園", "料金"], {
        alsoFound: ["保育所"],
        inBody: false,
      })
    ).toEqual({
      main: "「保育園の料金」と続けて書かれた議案は無いので、「保育園」と「料金」の両方が入った議案を出しています。",
      detail: "「保育所」という書き方でも探しています。",
    });
  });

  it("本文で見つけた議案があれば、それも伝える", () => {
    expect(
      describeSplitSearch("学校のいじめ", ["学校", "いじめ"], {
        alsoFound: [],
        inBody: true,
      }).detail
    ).toBe("説明の本文にだけ言葉が出てくる議案も入っています。");
  });

  it("3 つに分けたとき", () => {
    expect(
      describeSplitSearch("abc", ["a", "b", "c"], {
        alsoFound: [],
        inBody: false,
      })
    ).toEqual({
      main: "「abc」と続けて書かれた議案は無いので、「a」と「b」と「c」の全部が入った議案を出しています。",
      detail: "",
    });
  });
});
