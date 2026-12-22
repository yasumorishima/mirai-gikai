// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  detectPageTranslation,
  isPageTranslated,
  SKIP_LINK_LABEL,
  stripRuby,
  subscribePageTranslation,
  watchPageTranslation,
} from "./page-translation";

const root = document.documentElement;

beforeEach(() => {
  root.className = "";
  root.removeAttribute("data-translated");
  document.body.innerHTML = `<a href="#main-content"> ${SKIP_LINK_LABEL} </a><main></main>`;
});

const skipLink = () => document.querySelector("a") as HTMLAnchorElement;

describe("detectPageTranslation", () => {
  it("訳していないページは false", () => {
    expect(detectPageTranslation(document)).toBe(false);
  });

  it.each(["translated-ltr", "translated-rtl"])("html の %s で分かる", (c) => {
    root.classList.add("dark", c);
    expect(detectPageTranslation(document)).toBe(true);
  });

  it("「本文へ移動」の文が変わっていたら分かる", () => {
    skipLink().innerHTML = "<font>Skip to main content</font>";
    expect(detectPageTranslation(document)).toBe(true);
  });

  it("拡張機能がふりがなを付けただけなら、訳したとは見ない", () => {
    skipLink().innerHTML =
      "<ruby>本文<rt>ほんぶん</rt></ruby>へ<ruby>移動<rt>いどう</rt></ruby>";
    expect(detectPageTranslation(document)).toBe(false);
  });

  it("「本文へ移動」が無い・空のときは、訳したとは見ない", () => {
    skipLink().textContent = "";
    expect(detectPageTranslation(document)).toBe(false);
    skipLink().remove();
    expect(detectPageTranslation(document)).toBe(false);
  });
});

describe("stripRuby", () => {
  it("ふりがなを外し、分かれた文を 1 つにつなぐ", () => {
    const main = document.querySelector("main") as HTMLElement;
    main.innerHTML =
      "<p>28<ruby>路線<rp>（</rp><rt>ろせん</rt><rp>）</rp></ruby>を<ruby>市道<rt>しどう</rt></ruby>に<b>する</b></p>";
    stripRuby(main);
    expect(main.innerHTML).toBe("<p>28路線を市道に<b>する</b></p>");
    expect(main.querySelector("p")?.childNodes.length).toBe(2);
  });
});

describe("stripRuby（訳さない所）", () => {
  it("手で付けたふりがなは残す", () => {
    const main = document.querySelector("main") as HTMLElement;
    main.innerHTML = '<ruby>市<rt data-manual-ruby="">し</rt></ruby>';
    stripRuby(main);
    expect(main.querySelector("rt")).not.toBeNull();
  });

  it('translate="no" の中のふりがなは残す', () => {
    const main = document.querySelector("main") as HTMLElement;
    main.innerHTML =
      '<section translate="no"><ruby>市<rt>し</rt></ruby></section>';
    stripRuby(main);
    expect(main.querySelector("rt")).not.toBeNull();
  });
});

describe("watchPageTranslation", () => {
  let stop = () => {};
  afterEach(() => stop());

  it("訳されたら印を付けて知らせ、元に戻したら外す", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribePageTranslation(listener);
    stop = watchPageTranslation();
    expect(isPageTranslated()).toBe(false);

    root.classList.add("translated-ltr");
    await vi.waitFor(() => expect(isPageTranslated()).toBe(true));
    root.classList.remove("translated-ltr");
    await vi.waitFor(() => expect(isPageTranslated()).toBe(false));
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("見張り始めたときに、もう訳されていても分かる", () => {
    root.classList.add("translated-ltr");
    stop = watchPageTranslation();
    expect(isPageTranslated()).toBe(true);
  });
});
