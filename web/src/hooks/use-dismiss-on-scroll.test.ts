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
    scrollTo(200);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("出した直後のスクロールでは閉じない", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(true, onDismiss));
    scrollTo(200);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("知らせを出していないときは何もしない", () => {
    const onDismiss = vi.fn();
    renderHook(() => useDismissOnScroll(false, onDismiss));
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    scrollTo(200);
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
    scrollTo(300);
    expect(onDismiss).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DISMISS_GRACE_MS);
    scrollTo(400);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
