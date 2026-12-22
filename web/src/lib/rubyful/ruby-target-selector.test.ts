// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { rubyTargetSelector } from "./ruby-target-selector";

function setup() {
  document.body.innerHTML = `
    <header><p id="outside">見出しの外</p></header>
    <main>
      <h2 id="h2">定例会<span id="inner-span">中</span></h2>
      <div><p id="p">本文<a id="inner-a">議案</a></p></div>
      <ul><li id="li"><span id="li-span">予算</span></li></ul>
      <section><span id="top-span">区</span></section>
    </main>`;
}

const ids = (selector: string) =>
  [...document.querySelectorAll(selector)].map((el) => el.id);

describe("rubyTargetSelector", () => {
  it("ほかの入れ物の中に無い、main の中の外側の要素だけを選ぶ", () => {
    setup();
    expect(ids(rubyTargetSelector(true))).toEqual([
      "h2",
      "p",
      "li",
      "top-span",
    ]);
  });

  it("中の要素は選ばない（外側と一緒に付く）", () => {
    setup();
    const inner = document.getElementById("inner-span");
    expect(inner?.matches(rubyTargetSelector(true))).toBe(false);
  });

  it("lang の付いた所は選ばない", () => {
    document.documentElement.lang = "ja";
    document.body.innerHTML = `
      <main><p id="ja">横浜市会</p>
      <section lang="zh-Hans"><h2 id="zh">横滨市会</h2></section>
      <p id="ko" lang="ko">요코하마</p></main>`;
    expect(ids(rubyTargetSelector(true))).toEqual(["ja"]);
  });

  it(":is() を使えないときは、これまでどおり中の要素も選ぶ", () => {
    setup();
    expect(ids(rubyTargetSelector(false))).toEqual([
      "h2",
      "inner-span",
      "p",
      "inner-a",
      "li",
      "li-span",
      "top-span",
    ]);
  });
});
