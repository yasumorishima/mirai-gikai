// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { announceRubyChange } from "./init-rubyful";
import { RubyfulInitializer } from "./initializer";

const RUBY = '<ruby>横浜<rt class="rubyful-rt">よこはま</rt></ruby>';
const main = () => document.querySelector("main") as HTMLElement;

describe("RubyfulInitializer", () => {
  afterEach(() => {
    act(() => announceRubyChange(true));
    cleanup();
    document.body.innerHTML = "";
  });

  it("オフの知らせで、付いているふりがなと、遅れて付いたふりがなを外す", async () => {
    document.body.innerHTML = `<main><p>${RUBY}市</p></main>`;
    render(<RubyfulInitializer />);
    expect(main().querySelectorAll("rt")).toHaveLength(1);

    act(() => announceRubyChange(false));
    expect(main().innerHTML).toBe("<p>横浜市</p>");

    main().insertAdjacentHTML("beforeend", `<p>${RUBY}</p>`);
    await new Promise((r) => setTimeout(r, 0));
    expect(main().innerHTML).toBe("<p>横浜市</p><p>横浜</p>");
  });

  it("オンに戻したあとは、付いたふりがなを外さない", async () => {
    document.body.innerHTML = "<main><p>横浜市</p></main>";
    render(<RubyfulInitializer />);
    act(() => announceRubyChange(false));
    act(() => announceRubyChange(true));

    main().innerHTML = `<p>${RUBY}市</p>`;
    await new Promise((r) => setTimeout(r, 0));
    expect(main().querySelectorAll("rt")).toHaveLength(1);
  });
});
