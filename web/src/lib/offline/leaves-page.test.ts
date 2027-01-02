// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { leavingUrl } from "./leaves-page";

function press(selector: string, init: MouseEventInit = {}) {
  let result: string | null | undefined;
  const read = (event: MouseEvent) => {
    event.preventDefault();
    result = leavingUrl(event);
  };
  window.addEventListener("click", read, { once: true });
  document
    .querySelector(selector)
    ?.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, ...init })
    );
  return result;
}

describe("leavingUrl", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <a id="page" href="/faq"><span id="inside">質問</span></a>
      <a id="hash" href="#top">上へ</a>
      <a id="other-hash" href="/faq#a">別のページの中</a>
      <a id="blank" href="https://example.com/" target="_blank">外</a>
      <a id="tel" href="tel:000">電話</a>
      <a id="file" href="/a.ics" download>予定</a>
      <button id="button">ボタン</button>`;
  });

  it("別のページへ移るリンクは、中の字を押しても行き先を返す", () => {
    expect(press("#page")).toMatch(/\/faq$/);
    expect(press("#inside")).toMatch(/\/faq$/);
    expect(press("#other-hash")).toMatch(/\/faq#a$/);
  });

  it.each([
    "#hash",
    "#blank",
    "#tel",
    "#file",
    "#button",
  ])("%s は、いまのページが残るので null", (selector) => {
    expect(press(selector)).toBeNull();
  });

  it("別のタブで開く押し方は null", () => {
    expect(press("#page", { ctrlKey: true })).toBeNull();
    expect(press("#page", { metaKey: true })).toBeNull();
  });
});
