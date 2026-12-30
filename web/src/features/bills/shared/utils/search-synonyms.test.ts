import { describe, expect, it } from "vitest";
import { findKnownWord, searchVariants } from "./search-synonyms";

describe("searchVariants", () => {
  it.each([
    ["ゴミ", ["ごみ"]],
    ["国保", ["国民健康保険"]],
    ["水道代", ["水道料金"]],
    ["花博", ["園芸博", "GREEN×EXPO"]],
    ["子供", ["子ども", "こども"]],
    ["再エネ", ["再生可能エネルギー"]],
    ["ペット", ["動物愛護"]],
    ["病院代", ["医療費"]],
    ["土砂崩れ", ["土砂災害", "がけ"]],
    ["シニア", ["高齢者"]],
    ["男女平等", ["男女共同参画"]],
    ["車いす", ["車椅子"]],
    ["建て替え", ["建替え"]],
  ])("ふだんの言い方「%s」を、議案での書き方でも探す", (term, expected) => {
    expect(searchVariants(term)).toEqual(expected);
  });

  it.each([
    ["粗大ゴミ", ["粗大ごみ"]],
    ["国保料", ["国民健康保険料"]],
    ["障がい者", ["障害者"]],
    ["山下埠頭", ["山下ふ頭"]],
  ])("語の一部だけを置き換える（%s）", (term, expected) => {
    expect(searchVariants(term)).toEqual(expected);
  });

  it("同じ意味の書き方は、どちらで打っても探す", () => {
    expect(searchVariants("保育園")).toEqual(["保育所"]);
    expect(searchVariants("保育所")).toEqual(["保育園"]);
  });

  it("広い言葉から、ふだんの言い方へは広げない", () => {
    expect(searchVariants("ごみ")).toEqual([]);
    expect(searchVariants("高齢者")).toEqual([]);
  });

  it("長い語を先に当てる", () => {
    expect(searchVariants("学童保育")).toEqual(["放課後児童"]);
    expect(searchVariants("下水道代")).toEqual(["下水道使用料"]);
    expect(searchVariants("ワクチン接種")).toEqual(["予防接種"]);
    expect(searchVariants("子ども医療費")).toEqual(["小児医療費"]);
  });

  it("英字は大文字・小文字を分けず、ほかの語の中の字は拾わない", () => {
    expect(searchVariants("ir")).toEqual(["統合型リゾート", "カジノ"]);
    expect(searchVariants("IR誘致")).toEqual([
      "統合型リゾート誘致",
      "カジノ誘致",
    ]);
    expect(searchVariants("green×expo")).toEqual(["園芸博"]);
    expect(searchVariants("AIR")).toEqual([]);
  });

  it.each([
    "大学費用",
    "全国保育",
    "都市バス",
    "トイレットペーパー",
    "裁判所",
    "盲導犬",
  ])("別の言葉の一部には当てない（%s）", (term) => {
    expect(searchVariants(term)).toEqual([]);
  });

  it("ふだんの言い方を、議案での書き方でも探す", () => {
    expect(searchVariants("横浜DeNAベイスターズ")).toEqual(["横浜スタジアム"]);
    expect(searchVariants("防犯カメラ")).toEqual(["監視カメラ"]);
    expect(searchVariants("放課後キッズクラブ")).toEqual(["放課後児童クラブ"]);
    expect(searchVariants("非正規職員")).toEqual(["会計年度任用職員"]);
  });

  it("打たれた語を含む書き方は足さない（同じ議案しか見つからない）", () => {
    expect(searchVariants("地下鉄")).toEqual(["高速鉄道"]);
    expect(searchVariants("公園")).toEqual([]);
    expect(searchVariants("")).toEqual([]);
  });
});

describe("findKnownWord", () => {
  it("文の中の、対応表の言葉を見つける（長い語が先）", () => {
    expect(findKnownWord("敬老パス廃止")).toEqual({ at: 0, length: 4 });
    expect(findKnownWord("今の下水道代")).toEqual({ at: 2, length: 4 });
  });

  it("議案での書き方のほうも見つける", () => {
    expect(findKnownWord("ひとり親の手当")).toEqual({ at: 0, length: 4 });
  });

  it("無いとき・別の言葉の一部のときは null", () => {
    expect(findKnownWord("あああ")).toBeNull();
    expect(findKnownWord("大学費用")).toBeNull();
    expect(findKnownWord("AIR")).toBeNull();
  });
});
