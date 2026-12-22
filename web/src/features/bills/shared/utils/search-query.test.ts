import { describe, expect, it } from "vitest";
import {
  normalizeSearchQuery,
  rankSearchCandidates,
  SEARCH_QUERY_MAX_LENGTH,
  splitSearchTerms,
  toIlikePattern,
} from "./search-query";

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
