// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isRubySuspended, markRubyfulLoadFailed } from "./init-rubyful";
import { useRubyToggle } from "./use-ruby-toggle";

describe("useRubyToggle", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    Object.defineProperty(window, "location", {
      value: { ...originalLocation, reload: vi.fn() },
      writable: true,
    });
    localStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: originalLocation,
      writable: true,
    });
  });

  it("初期状態: localStorage未設定時、rubyEnabledがfalse", () => {
    const { result } = renderHook(() => useRubyToggle());
    expect(result.current.rubyEnabled).toBe(false);
  });

  it("localStorage初期値反映: trueが設定されていたらuseEffect後にrubyEnabledがtrue", () => {
    localStorage.setItem("rubyful-enabled", "true");
    const { result } = renderHook(() => useRubyToggle());
    expect(result.current.rubyEnabled).toBe(true);
  });

  it("handleRubyToggle(true): スクリプトがまだ届いていないだけなら、読み直さずに待つ", () => {
    const { result } = renderHook(() => useRubyToggle());

    act(() => {
      result.current.handleRubyToggle(true);
    });

    expect(result.current.rubyEnabled).toBe(true);
    expect(result.current.applying).toBe(true);
    expect(window.location.reload).not.toHaveBeenCalled();
  });

  it("届くのを待っている途中でオフにしたら、読み直さずに待つのをやめる", () => {
    const { result } = renderHook(() => useRubyToggle());

    act(() => {
      result.current.handleRubyToggle(true);
    });
    act(() => {
      result.current.handleRubyToggle(false);
    });

    expect(result.current.rubyEnabled).toBe(false);
    expect(result.current.applying).toBe(false);
    expect(localStorage.getItem("rubyful-enabled")).not.toBe("true");
    expect(window.location.reload).not.toHaveBeenCalled();
  });

  it("toggle後のlocalStorage: handleRubyToggle(true)後にlocalStorageにtrueが保存される", () => {
    document.body.innerHTML = '<rt class="rubyful-rt">テスト</rt>';

    const { result } = renderHook(() => useRubyToggle());

    act(() => {
      result.current.handleRubyToggle(true);
    });

    expect(localStorage.getItem("rubyful-enabled")).toBe("true");

    document.body.innerHTML = "";
  });

  it("handleRubyToggle(true): スクリプトが読み込み済みなら読み直さず、その場で起動する", () => {
    const init = vi.fn();
    window.RubyfulV2 = { init };

    const { result } = renderHook(() => useRubyToggle());

    act(() => {
      result.current.handleRubyToggle(true);
    });

    expect(result.current.rubyEnabled).toBe(true);
    expect(init).toHaveBeenCalledTimes(1);
    expect(window.location.reload).not.toHaveBeenCalled();

    // 付け始めたあとにオフにしたときも、読み直さない
    act(() => {
      result.current.handleRubyToggle(false);
    });
    expect(result.current.rubyEnabled).toBe(false);
    expect(isRubySuspended()).toBe(true);
    expect(window.location.reload).not.toHaveBeenCalled();
    act(() => {
      result.current.handleRubyToggle(true);
    });
    expect(isRubySuspended()).toBe(false);
    expect(init).toHaveBeenCalledTimes(1);

    window.RubyfulV2 = undefined;
  });

  it("ready: 保存された設定を読んだあと true になる", () => {
    const { result } = renderHook(() => useRubyToggle());
    expect(result.current.ready).toBe(true);
  });

  describe("ふりがなを付けている途中の表示", () => {
    afterEach(() => {
      document.body.innerHTML = "";
    });

    it("オンで開いて本文にまだふりがなが無いときは applying が true、付いたら false", async () => {
      localStorage.setItem("rubyful-enabled", "true");
      document.body.innerHTML = "<main><p>横浜</p></main>";
      const { result } = renderHook(() => useRubyToggle());
      expect(result.current.applying).toBe(true);

      await act(async () => {
        document.body.innerHTML =
          '<main><p><ruby>横浜<rt class="rubyful-rt">よこはま</rt></ruby></p></main>';
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(result.current.applying).toBe(false);
    });

    it("手で付けたふりがな（data-manual-ruby）だけでは付いたとみなさない", () => {
      localStorage.setItem("rubyful-enabled", "true");
      document.body.innerHTML =
        '<main><ruby>横浜<rt data-manual-ruby="">よこはま</rt></ruby></main>';
      const { result } = renderHook(() => useRubyToggle());
      expect(result.current.applying).toBe(true);
    });

    it("オフで開いたときは applying にしない", () => {
      document.body.innerHTML = "<main><p>横浜</p></main>";
      const { result } = renderHook(() => useRubyToggle());
      expect(result.current.applying).toBe(false);
    });

    it("押してオンにしたら、付いたあとに notice が done になる", async () => {
      document.body.innerHTML = "<main><p>横浜</p></main>";
      window.RubyfulV2 = { init: vi.fn() };
      const { result } = renderHook(() => useRubyToggle());

      act(() => {
        result.current.handleRubyToggle(true);
      });
      expect(result.current.applying).toBe(true);
      expect(result.current.notice).toBe(null);

      await act(async () => {
        document.body.innerHTML =
          '<main><p><ruby>横浜<rt class="rubyful-rt">よこはま</rt></ruby></p></main>';
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(result.current.applying).toBe(false);
      expect(result.current.notice).toBe("done");
      window.RubyfulV2 = undefined;
    });

    it("オンのまま開いただけのときは、付いても notice を出さない", async () => {
      localStorage.setItem("rubyful-enabled", "true");
      document.body.innerHTML = "<main><p>横浜</p></main>";
      const { result } = renderHook(() => useRubyToggle());
      await act(async () => {
        document.body.innerHTML =
          '<main><p><ruby>横浜<rt class="rubyful-rt">よこはま</rt></ruby></p></main>';
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(result.current.applying).toBe(false);
      expect(result.current.notice).toBe(null);
    });
  });

  // 読み込みに失敗した印はページを読み直すまで残るので、最後に確かめる
  it("スクリプトを読み込めなかったら、待つのをやめて知らせる。押し直してもページは読み直さない", () => {
    const { result } = renderHook(() => useRubyToggle());
    act(() => {
      result.current.handleRubyToggle(true);
    });
    expect(result.current.applying).toBe(true);

    act(() => {
      markRubyfulLoadFailed();
    });
    expect(result.current.applying).toBe(false);
    expect(result.current.notice).toBe("failed");
    expect(window.location.reload).not.toHaveBeenCalled();

    act(() => {
      result.current.handleRubyToggle(true);
    });
    expect(window.location.reload).not.toHaveBeenCalled();
  });
});
