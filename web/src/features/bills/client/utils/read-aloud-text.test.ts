// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { splitForSpeech } from "../../shared/utils/speech-chunks";
import { collectReadAloudText } from "./read-aloud-text";

function rootsOf(html: string): Element[] {
  document.body.innerHTML = html;
  return Array.from(document.querySelectorAll("[data-read-aloud]"));
}

describe("collectReadAloudText", () => {
  it("見出し・段落・項目を行に分ける", () => {
    const roots = rootsOf(`
      <div data-read-aloud>
        <h2>何の報告か</h2>
        <p>市が<strong>払います</strong>。</p>
        <ul><li>合計：39件</li><li><p>総額：約1,332万円</p></li></ul>
      </div>`);
    expect(splitForSpeech(collectReadAloudText(roots))).toEqual([
      "何の報告か",
      "市が払います。",
      "合計：39件",
      "総額：約1,332万円",
    ]);
  });

  it("ふりがなは読まない", () => {
    const roots = rootsOf(
      `<p data-read-aloud><ruby>議案<rp>(</rp><rt>ぎあん</rt><rp>)</rp></ruby>です。</p>`
    );
    expect(collectReadAloudText(roots).trim()).toBe("議案です。");
  });

  it("aria-hidden の飾りは読まない", () => {
    const roots = rootsOf(
      `<p data-read-aloud>子育て<span aria-hidden="true">👶</span></p>`
    );
    expect(collectReadAloudText(roots).trim()).toBe("子育て");
  });

  it("印の付いた所を順に読み、ほかは読まない", () => {
    const roots = rootsOf(`
      <h1 data-read-aloud>題名</h1>
      <p>2026.12.04 提出</p>
      <p data-read-aloud>あらまし。</p>`);
    expect(splitForSpeech(collectReadAloudText(roots))).toEqual([
      "題名",
      "あらまし。",
    ]);
  });

  it("本文の中の大見出し（題名と同じ）は読まず、題名の印の h1 は読む", () => {
    const roots = rootsOf(`
      <h1 data-read-aloud>題名</h1>
      <p data-read-aloud>あらまし。</p>
      <div data-read-aloud><h1>題名</h1><h2>何の報告か</h2></div>`);
    expect(splitForSpeech(collectReadAloudText(roots))).toEqual([
      "題名",
      "あらまし。",
      "何の報告か",
    ]);
  });

  it("本文に差し込んだ案内は読まない", () => {
    const roots = rootsOf(`
      <div data-read-aloud>
        <p>本文。</p>
        <div data-read-aloud-skip><p>説明の詳しさを切り替えられます</p></div>
        <h2>ことばの説明</h2>
      </div>`);
    expect(splitForSpeech(collectReadAloudText(roots))).toEqual([
      "本文。",
      "ことばの説明",
    ]);
  });

  it("表はますごとに読む", () => {
    const roots = rootsOf(`
      <table data-read-aloud>
        <tr><th>区分</th><th>金額</th></tr>
        <tr><td>歳入</td><td>100万円</td></tr>
      </table>`);
    expect(splitForSpeech(collectReadAloudText(roots))).toEqual([
      "区分",
      "金額",
      "歳入",
      "100万円",
    ]);
  });
});
