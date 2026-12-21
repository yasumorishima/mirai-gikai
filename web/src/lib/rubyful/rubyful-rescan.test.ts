// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addsRubyResult,
  rememberTightenedContent,
  requestRubyRescan,
} from "./rubyful-rescan";

function recordOf(...nodes: Node[]): MutationRecord {
  return { addedNodes: nodes as unknown as NodeList } as MutationRecord;
}

describe("addsRubyResult", () => {
  it("Rubyful の書き込んだふりがなを含む変化を見分ける", () => {
    const p = document.createElement("p");
    p.innerHTML = '<ruby>議会<rt class="rubyful-rt">ぎかい</rt></ruby>';
    expect(addsRubyResult(recordOf(p))).toBe(true);
    expect(addsRubyResult(recordOf(p.querySelector("rt") as Node))).toBe(true);
  });

  it("ふりがなの無い変化・文字だけの変化・手で付けたふりがなは数えない", () => {
    const span = document.createElement("span");
    span.textContent = "区";
    const manual = document.createElement("ruby");
    manual.innerHTML = "<rt data-manual-ruby>く</rt>";
    expect(addsRubyResult(recordOf(span))).toBe(false);
    expect(addsRubyResult(recordOf(document.createTextNode("中")))).toBe(false);
    expect(addsRubyResult(recordOf(manual))).toBe(false);
  });
});

describe("requestRubyRescan", () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("main の直下に空の span を一瞬置いて外す", () => {
    vi.useFakeTimers();
    document.body.innerHTML = "<main><p>本文</p></main>";
    requestRubyRescan();
    const main = document.querySelector("main") as HTMLElement;
    const marker = main.lastElementChild as HTMLElement;
    expect(marker.tagName).toBe("SPAN");
    expect(marker.textContent).toBe("");
    expect(marker.hidden).toBe(true);
    vi.runAllTimers();
    expect(main.querySelectorAll("span")).toHaveLength(0);
  });

  it("main が無いページでは何もしない", () => {
    document.body.innerHTML = "<div>本文</div>";
    expect(() => requestRubyRescan()).not.toThrow();
    expect(document.querySelectorAll("span")).toHaveLength(0);
  });
});

describe("rememberTightenedContent", () => {
  it("詰めて中身が変わった要素だけ、今の中身を覚え直す", () => {
    document.body.innerHTML = "<p id='a'>あ</p><p id='b'>い</p>";
    const a = document.getElementById("a") as HTMLElement;
    const b = document.getElementById("b") as HTMLElement;
    const detached = document.createElement("p");
    const processed = new Map<Element, string>([
      [a, "古い"],
      [b, "い"],
      [detached, "外れた"],
    ]);
    rememberTightenedContent(processed);
    expect(processed.get(a)).toBe("あ");
    expect(processed.get(b)).toBe("い");
    expect(processed.get(detached)).toBe("外れた");
  });

  it("控えが無ければ何もしない", () => {
    expect(() => rememberTightenedContent(undefined)).not.toThrow();
  });
});
