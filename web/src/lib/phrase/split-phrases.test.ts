import { describe, expect, it } from "vitest";
import { splitPhrases } from "./split-phrases";

describe("splitPhrases", () => {
  it.each([
    "地域政党よこはま",
    "横浜の風",
    "こども園",
    "万騎が原小学校",
    "榎が丘小学校",
    "希望が丘",
  ])("名前の途中（%s）では分けない", (name) => {
    const phrases = splitPhrases(`${name}の話`);
    const word = name.replace("地域政党", "").replace("小学校", "");
    expect(phrases.some((p) => p.includes(word))).toBe(true);
    expect(phrases.join("")).toBe(`${name}の話`);
  });

  it("語の途中では分けない", () => {
    const phrases = splitPhrases(
      "このサービスは政党チームみらいが運営しているものではありません"
    );
    expect(phrases.length).toBeGreaterThan(1);
    // 「ありま／せん」のように語の途中で切れない
    expect(phrases.at(-1)).toMatch(/ありません$/);
    expect(phrases.some((p) => p.endsWith("ありま"))).toBe(false);
  });

  it("分けた文字をつなぐと元の文に戻る（数字・英字・記号を含む）", () => {
    const text =
      "令和8年第4回定例会以降の議案には、すべて要約があります（70件中1件）。GitHub";
    expect(splitPhrases(text).join("")).toBe(text);
  });

  it("「：」などの記号を、行の頭に来る所で分けない", () => {
    const text = "介護サービスの費用など（保険給付費）：約3,195億円";
    const phrases = splitPhrases(text);
    expect(phrases.join("")).toBe(text);
    expect(phrases.filter((p) => /^[：、。）」]/.test(p))).toEqual([]);
  });

  it("記号が続くときも、記号で始まる文も、元の文に戻る", () => {
    for (const text of ["保険料（介護）、使用料(下水)など", "）から始まる文"]) {
      const phrases = splitPhrases(text);
      expect(phrases.join("")).toBe(text);
      expect(phrases.slice(1).filter((p) => /^[）)、]/.test(p))).toEqual([]);
    }
  });

  it("「第」「令和」と、すぐ後の数の間で分けない", () => {
    for (const text of [
      "令和8年（2026年）第4回定例会の議案をすべて見る",
      "令和2年度横浜市公共事業用地費会計歳入歳出決算",
    ]) {
      const phrases = splitPhrases(text);
      expect(phrases.join("")).toBe(text);
      expect(phrases.filter((p) => /(?:第|令和)$/.test(p))).toEqual([]);
    }
  });

  it("始めかっこを、行の終わりに残さない", () => {
    for (const text of [
      "外側の護岸の地盤を固める工事（その16）",
      "「（仮称）公園」をつくる工事（",
    ]) {
      const phrases = splitPhrases(text);
      expect(phrases.join("")).toBe(text);
      expect(phrases.slice(0, -1).filter((p) => /[（「]$/.test(p))).toEqual([]);
      expect(phrases).not.toContain("");
    }
  });

  it("長い文節は、言葉の途中にならない所でもう 1 つ分ける", () => {
    const cases: [string, string][] = [
      ["チームみらいの公式サイトではありません", "公式サイト|ではありません"],
      ["全会一致でなかったのは、20件です", "全会一致|でなかったのは、"],
    ];
    for (const [text, expected] of cases) {
      const phrases = splitPhrases(text);
      expect(phrases.join("")).toBe(text);
      expect(phrases.join("|")).toContain(expected);
    }
  });

  it("「拒んではならない」「〜ではなるべく」は、途中で分けない", () => {
    for (const text of [
      "正当な理由がなければ拒んではならないと決める",
      "市立の小学校ではなるべく使う",
    ]) {
      expect(splitPhrases(text).join("|")).not.toMatch(/\|では/);
    }
  });

  it("金額は長くても途中で分けない", () => {
    expect(splitPhrases("契約の金額は22億4,400万円です").join("|")).toContain(
      "22億4,400万円"
    );
  });

  it("空の文は空の配列", () => {
    expect(splitPhrases("")).toEqual([]);
  });

  it("数の途中では分けない（「令和1／3年」と読み違えないように）", () => {
    const text = "期間は令和9年から令和13年までです";
    const phrases = splitPhrases(text);
    expect(phrases.join("")).toBe(text);
    expect(phrases.join("|")).toContain("令和13年まで");
  });
});
