import { describe, expect, it } from "vitest";
import {
  bodySearchForms,
  combineSearchTerms,
  hasOwnWord,
  normalizeSearchQuery,
  rankSearchCandidates,
  SEARCH_QUERY_MAX_LENGTH,
  searchForms,
  splitSearchTerms,
  toIlikePattern,
} from "./search-query";

describe("hasOwnWord", () => {
  it("「下水道料金」の中の字だけなら false", () => {
    expect(hasOwnWord(["下水道料金の減免"], "水道料金")).toBe(false);
    expect(
      hasOwnWord(["下水道料金の減免", "水道料金と下水道料金"], "水道料金")
    ).toBe(true);
  });
});

describe("normalizeSearchQuery", () => {
  it("空・空白だけなら null", () => {
    expect(normalizeSearchQuery(undefined)).toBeNull();
    expect(normalizeSearchQuery("")).toBeNull();
    expect(normalizeSearchQuery(" 　 ")).toBeNull();
  });

  it("全角英数と全角スペースをそろえる", () => {
    expect(normalizeSearchQuery("　ＡＩ　 保育  ")).toBe("AI 保育");
  });

  it("長すぎる入力は切る", () => {
    const q = normalizeSearchQuery("あ".repeat(80));
    expect(q).toHaveLength(SEARCH_QUERY_MAX_LENGTH);
  });
});

describe("splitSearchTerms", () => {
  it("* は取り除く（Data API では「何でも」になるため）", () => {
    expect(splitSearchTerms("*")).toEqual([]);
    expect(splitSearchTerms("保*育 *")).toEqual(["保", "育"]);
  });

  it("重複を除き、3 語までにする", () => {
    expect(splitSearchTerms("保育 保育 料金 条例 予算")).toEqual([
      "保育",
      "料金",
      "条例",
    ]);
  });
});

describe("toIlikePattern", () => {
  it("前後に % を付ける", () => {
    expect(toIlikePattern("保育")).toBe("%保育%");
  });

  it("% と _ と \\ は文字として扱う", () => {
    expect(toIlikePattern("100%_a\\b")).toBe("%100\\%\\_a\\\\b%");
  });
});

describe("rankSearchCandidates", () => {
  const starts = new Map([
    ["old", "2020-02-01"],
    ["new", "2026-09-01"],
  ]);

  it("新しい定例会から、同じ回は番号順に並べる", () => {
    const ranked = rankSearchCandidates(
      [
        { id: "a", name: "市第10号議案", council_session_id: "new" },
        { id: "b", name: "市第1号議案", council_session_id: "old" },
        { id: "c", name: "市第2号議案", council_session_id: "new" },
        { id: "d", name: "市第3号議案", council_session_id: null },
      ],
      starts
    );
    expect(ranked.map((c) => c.id)).toEqual(["c", "a", "b", "d"]);
  });

  it("名前が同じでも、候補の並びによらず同じ順になる（ページの境目で重なりや抜けを出さない）", () => {
    const candidates = ["a", "b", "c"].map((id) => ({
      id,
      name: "請願",
      council_session_id: "new",
    }));
    const ranked = rankSearchCandidates([...candidates].reverse(), starts);
    expect(ranked.map((c) => c.id)).toEqual(["a", "b", "c"]);
  });
});

describe("combineSearchTerms", () => {
  const bills = (...ids: string[]) => ids.map((id) => ({ id }));

  it("ほかの書き方で当たった議案も入れ、重なりは 1 件にする", () => {
    const { candidates, alsoFound } = combineSearchTerms([
      {
        typed: bills("a", "b"),
        others: [{ word: "保育所", bills: bills("b", "c") }],
      },
    ]);
    expect(candidates.map((c) => c.id)).toEqual(["a", "b", "c"]);
    expect(alsoFound).toEqual(["保育所"]);
  });

  it("語が複数なら、どの語も（どれかの書き方で）含む議案だけ", () => {
    const { candidates, alsoFound } = combineSearchTerms([
      { typed: [], others: [{ word: "ごみ", bills: bills("a", "b") }] },
      { typed: bills("b", "c"), others: [] },
    ]);
    expect(candidates.map((c) => c.id)).toEqual(["b"]);
    expect(alsoFound).toEqual(["ごみ"]);
  });

  it("結果を増やさなかった書き方は知らせない", () => {
    const { alsoFound } = combineSearchTerms([
      {
        typed: bills("a"),
        others: [
          { word: "同じ議案だけ", bills: bills("a") },
          { word: "もう一方の語で落ちる", bills: bills("z") },
        ],
      },
      { typed: bills("a"), others: [] },
    ]);
    expect(alsoFound).toEqual([]);
  });

  it("語が無ければ空", () => {
    expect(combineSearchTerms([])).toEqual({ candidates: [], alsoFound: [] });
  });
});

describe("bodySearchForms", () => {
  it("英数字のある語は、全角でも探す", () => {
    expect(bodySearchForms("YMCA")).toEqual(["YMCA", "ＹＭＣＡ"]);
    expect(bodySearchForms("tvk")).toEqual(["tvk", "ｔｖｋ"]);
    expect(bodySearchForms("第2期")).toEqual(["第2期", "第２期"]);
  });

  it("「%」だけが全角の書き方でも探す", () => {
    expect(bodySearchForms("50%")).toEqual(["50%", "50％", "５０％"]);
  });

  it("英数字の無い語は、そのまま 1 回だけ", () => {
    expect(bodySearchForms("保育")).toEqual(["保育"]);
  });
});

describe("searchForms", () => {
  it("ふつうの語は、そのまま探す", () => {
    expect(searchForms("保育")).toEqual(["保育"]);
    expect(searchForms("がん検診")).toEqual(["がん検診"]);
  });

  it.each([
    ["うつ", "産後うつの早期把握"],
    ["がん", "肺がんなど"],
    ["がけ", "道路がけ緊急防災対策"],
  ])("「%s」は、その言葉が出てくる説明に当てる", (word, text) => {
    expect(searchForms(word).some((form) => text.includes(form))).toBe(true);
  });

  it.each([
    ["がけ", ["思いがけない支出", "子どもがけがをした", "手がける大工"]],
    ["がん", ["護岸（ごがん）", "請願（せいがん）", "元利（がんり）"]],
    ["うつ", ["どうつくる", "きょうつう"]],
  ])("「%s」は、ほかの言葉の中の字に当てない", (word, texts) => {
    for (const text of texts) {
      expect(searchForms(word).some((form) => text.includes(form))).toBe(false);
    }
  });
});
