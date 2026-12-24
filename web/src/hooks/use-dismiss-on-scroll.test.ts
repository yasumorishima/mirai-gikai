// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DISMISS_GRACE_MS,
  hasScrolledEnough,
  useDismissOnScroll,
} from "./use-dismiss-on-scroll";

describe("hasScrolledEnough", () => {
  it("48px 以上動いたら閉じる（上下どちらでも）", () => {
    expect(hasScrolledEnough(100, 148)).toBe(true);
    expect(hasScrolledEnough(100, 52)).toBe(true);
  });

  it("少しだけなら閉じない", () => {
    expect(hasScrolledEnough(100, 140)).toBe(false);
  });
});

describe("useDismissOnScroll", () => {
  const scrollTo = (y: number) => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    window.dispatchEvent(new Event("scroll"));
  };
  /** 人がホイールで動かす */
  const wheelTo = (y: number) => {
    window.dispatchEvent(new Event("wheel"));
    scrollTo(y);
  };
  const press = (key: string) =>
    window.dispatchEvent(new KeyboardEvent("keydown", { key }));

  beforeEach(() => {
    vi.useFakeTimers();
    scrollTo(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("出してしばらくしてからスクロールすると閉じる", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(true, onDismiss));
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    wheelTo(200);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("画面を動かすキーでも閉じる", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(true, onDismiss));
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    press("PageDown");
    scrollTo(200);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("ふりがなが付くなどして、ひとりでに動いただけでは閉じない", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(true, onDismiss));
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    scrollTo(200);
    // 画面を動かさないキーや、ページの中を押しただけのときも同じ
    press("Shift");
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    scrollTo(400);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("操作より先に画面が動いていても、動く前の位置から数える", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(true, onDismiss));
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    Object.defineProperty(window, "scrollY", {
      value: 200,
      configurable: true,
    });
    wheelTo(200);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("出した直後のスクロールでは閉じない", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(true, onDismiss));
    wheelTo(200);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("知らせを出していないときは何もしない", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(false, onDismiss));
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    wheelTo(200);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("見張りを止めてまた始めたら、猶予も取り直す", () => {
    const onDismiss = vi.fn();
    const { rerender } = renderHook(
      ({ active }) => useDismissOnScroll(active, onDismiss),
      { initialProps: { active: true } }
    );
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    rerender({ active: false });
    rerender({ active: true });
    // 始め直した直後（ページの入れ替えで動いた分）では閉じない
    wheelTo(300);
    expect(onDismiss).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    wheelTo(400);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
