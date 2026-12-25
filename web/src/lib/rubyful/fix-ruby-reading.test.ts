// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fixRubyReadings } from "./fix-ruby-reading";

const ruby = (base: string, rt: string) =>
  `<ruby aria-label="${rt}">${base}<rt>${rt}</rt></ruby>`;

function readings(html: string) {
  const root = document.createElement("p");
  root.innerHTML = html;
  fixRubyReadings(root);
  fixRubyReadings(root);
  return [...root.querySelectorAll("ruby")].map((r) => {
    expect(r.getAttribute("aria-label")).toBe(
      r.querySelector("rt")?.textContent
    );
    return r.querySelector("rt")?.textContent;
  });
}

describe("fixRubyReadings", () => {
  it("数字のすぐ後の「月」は「がつ」と読む", () => {
    expect(readings(`4${ruby("月", "つき")}1${ruby("日", "にち")}`)).toEqual([
      "がつ",
      "にち",
    ]);
  });

  it("数字の後でない「月」（月を押すと・その月）はそのまま", () => {
    expect(
      readings(`${ruby("月", "つき")}を押す。その${ruby("月", "つき")}`)
    ).toEqual(["つき", "つき"]);
  });

  it("期間や料金の「1月」「3月」はそのまま", () => {
    const month = ruby("月", "つき");
    for (const html of [
      `1平方メートル1${month}につき3,000円`,
      `1平方メートル1${month}1,500円`,
      `1台1${month}`,
      `終了後3${month}${ruby("以上", "いじょう")}`,
      `1${month}${ruby("間", "かん")}`,
      `1${ruby("月間", "つきかん")}`,
    ]) {
      expect(readings(html)[0]).toMatch(/^つき/);
    }
    expect(readings(`令和8年1${month}${ruby("以後", "いご")}`)[0]).toBe("がつ");
  });

  it("数字と「月」の間に空の文字やコメント・空白があっても直す", () => {
    expect(readings(`4<!-- --><wbr>${ruby("月", "つき")}`)).toEqual(["がつ"]);
    expect(readings(`4 ${ruby("月", "つき")}`)).toEqual(["がつ"]);
  });

  it("「占用」は「せんよう」と読む（1 語でも、分かれていても、語の途中でも）", () => {
    expect(readings(ruby("占用料", "うらないようりょう"))).toEqual([
      "せんようりょう",
    ]);
    expect(
      readings(`${ruby("占", "うらない")}${ruby("用料", "ようりょう")}`)
    ).toEqual(["せん", "ようりょう"]);
    expect(readings(ruby("道路占用料", "どうろうらないようりょう"))).toEqual([
      "どうろせんようりょう",
    ]);
  });

  it("「占い」はそのまま", () => {
    expect(readings(`${ruby("占", "うらない")}の店`)).toEqual(["うらない"]);
  });

  it("1 字だけで立つ漢字は「ひと」「みち」のように読む", () => {
    expect(readings(`入る${ruby("人", "じん")}が`)).toEqual(["ひと"]);
    expect(readings(`${ruby("道", "どう")}を`)).toEqual(["みち"]);
    expect(
      readings(
        `${ruby("年", "ねん")}によって${ruby("土地", "とち")}の${ruby("形", "がた")}を`
      )
    ).toEqual(["とし", "とち", "かたち"]);
  });

  it("漢字・数字・カタカナに続くときと、もう合っている読みはそのまま", () => {
    expect(readings(`アメリカ${ruby("人", "じん")}が`)).toEqual(["じん"]);
    expect(readings(`${ruby("成", "せい")}${ruby("人", "じん")}の`)).toEqual([
      "せい",
      "じん",
    ]);
    expect(readings(`3${ruby("次", "じ")}の`)).toEqual(["じ"]);
    expect(readings(`3${ruby("年", "ねん")}によって`)).toEqual(["ねん"]);
    expect(readings(`5${ruby("人", "にん")}が`)).toEqual(["にん"]);
    expect(readings(`ひな${ruby("形", "がた")}を`)).toEqual(["がた"]);
  });

  it("「繰越明許費」と「児童相談所」の読みをそろえる", () => {
    expect(
      readings(
        `${ruby("繰越", "くりこし")}${ruby("明", "めい")}${ruby("許", "もと")}${ruby("費", "ひ")}`
      )
    ).toEqual(["くりこし", "めい", "きょ", "ひ"]);
    expect(
      readings(
        `${ruby("児童", "じどう")}${ruby("相談", "そうだん")}${ruby("所", "しょ")}`
      )
    ).toEqual(["じどう", "そうだん", "じょ"]);
  });

  it("五十音の「あ行」は「ぎょう」。「〜か行く」などはそのまま", () => {
    expect(readings(`あ${ruby("行", "くだり")}`)).toEqual(["ぎょう"]);
    expect(readings(`か${ruby("行", "ゆき")}`)).toEqual(["ぎょう"]);
    expect(readings(`どこか${ruby("行", "い")}く`)).toEqual(["い"]);
  });
});
