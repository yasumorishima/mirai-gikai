// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useActiveSection, WIDE_QUERY } from "./use-active-section";

/** ページの上から 500・1000・3000px にある見出し（jsdom は並べないので位置を作る） */
const TOPS: Record<string, number> = { a: 500, b: 1000, c: 3000 };
const IDS = Object.keys(TOPS);
let wide = true;

const frame = () =>
  act(async () => {
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
const scrollTo = async (y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
  await frame();
};

beforeEach(() => {
  wide = true;
  vi.stubGlobal("matchMedia", () => ({ matches: wide }));
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: 4000,
    configurable: true,
  });
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  for (const id of IDS) {
    const el = document.createElement("h2");
    el.id = id;
    el.getBoundingClientRect = () =>
      ({ top: TOPS[id] - window.scrollY }) as DOMRect;
    document.body.append(el);
  }
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("useActiveSection", () => {
  it("送った所の見出しになる", async () => {
    const { result } = renderHook(() => useActiveSection(IDS));
    expect(result.current.active).toBeNull();
    await scrollTo(1000);
    expect(result.current.active).toBe("b");
  });

  it("押した見出しは、上まで来なくても選んだままにする", async () => {
    const { result } = renderHook(() => useActiveSection(IDS));
    act(() => result.current.press("c"));
    await scrollTo(2500);
    expect(result.current.active).toBe("c");
  });

  it("押したあと「戻る」で動いたら、戻った所の見出しになる", async () => {
    const { result } = renderHook(() => useActiveSection(IDS));
    act(() => result.current.press("c"));
    await scrollTo(2500);
    await scrollTo(500);
    expect(result.current.active).toBe("a");
    await scrollTo(0);
    expect(result.current.active).toBeNull();
  });

  it("押したあと自分で送り始めたら、数え直す", async () => {
    const { result } = renderHook(() => useActiveSection(IDS));
    act(() => result.current.press("c"));
    await scrollTo(2500);
    window.dispatchEvent(new Event("wheel"));
    await scrollTo(2501);
    expect(result.current.active).toBe("b");
  });

  it("狭い画面では選ばない", async () => {
    wide = false;
    const { result } = renderHook(() => useActiveSection(IDS));
    await scrollTo(1000);
    act(() => result.current.press("c"));
    expect(result.current.active).toBeNull();
  });

  it("広い画面の条件は、globals.css の wide: と同じ", () => {
    const css = readFileSync(
      join(process.cwd(), "src/app/globals.css"),
      "utf8"
    );
    expect(css).toContain(`@media screen and ${WIDE_QUERY}`);
  });
});
