// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { keepReadingPosition } from "./keep-reading-position";

/** 画面の読んでいる所に hit があり、書き換えると measured の位置が変わる */
function setUp(hit: Element, measured: Element, before: number, after: number) {
  let top = before;
  document.elementFromPoint = () => hit;
  measured.getBoundingClientRect = () => ({ top, height: 24 }) as DOMRect;
  const scrollBy = vi.fn();
  window.scrollBy = scrollBy;
  return {
    scrollBy,
    shift: () => {
      top = after;
    },
  };
}

describe("keepReadingPosition", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    window.scrollY = 0;
  });

  it("上へずれた分だけ戻す（<ruby> に当たったら、その外側で測る）", () => {
    document.body.innerHTML =
      "<main><p>横<ruby>浜<rt>はま</rt></ruby></p></main>";
    const p = document.querySelector("p") as Element;
    const rt = document.querySelector("rt") as Element;
    window.scrollY = 500;
    const { scrollBy, shift } = setUp(rt, p, 300, 180);

    keepReadingPosition(() => {
      rt.parentElement?.replaceWith("浜");
      shift();
    });

    expect(p.textContent).toBe("横浜");
    expect(scrollBy).toHaveBeenCalledWith({ top: -120, behavior: "instant" });
  });

  it("すき間に当たって一覧全体が返っても、中の低い要素を基準にする", () => {
    document.body.innerHTML = "<main><ul><li>文</li></ul></main>";
    const ul = document.querySelector("ul") as Element;
    const li = document.querySelector("li") as Element;
    window.scrollY = 500;
    const { scrollBy, shift } = setUp(li, li, 300, 220);
    ul.getBoundingClientRect = () => ({ top: -400, height: 9000 }) as DOMRect;
    const hits = [ul, ul, li];
    document.elementFromPoint = () => hits.shift() ?? ul;

    keepReadingPosition(shift);

    expect(scrollBy).toHaveBeenCalledWith({ top: -80, behavior: "instant" });
  });

  it("ページの先頭にいるときと、本文の外では動かさない", () => {
    document.body.innerHTML = "<header>題</header><main><p>文</p></main>";
    const p = document.querySelector("p") as Element;
    const header = document.querySelector("header") as Element;

    const atTop = setUp(p, p, 300, 180);
    keepReadingPosition(atTop.shift);
    expect(atTop.scrollBy).not.toHaveBeenCalled();

    window.scrollY = 500;
    const outside = setUp(header, header, 300, 180);
    keepReadingPosition(outside.shift);
    expect(outside.scrollBy).not.toHaveBeenCalled();
  });
});
