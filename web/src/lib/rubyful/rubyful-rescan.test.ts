// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addsRubyResult,
  isFinishedContent,
  lacksRuby,
  rememberFinishedContents,
  requestRubyRescan,
  watchMissingRuby,
} from "./rubyful-rescan";

const RUBY = '<ruby>議会<rt class="rubyful-rt">ぎかい</rt></ruby>';

function recordOf(...nodes: Node[]): MutationRecord {
  return { addedNodes: nodes as unknown as NodeList } as MutationRecord;
}

describe("addsRubyResult", () => {
  it("Rubyful の書き込んだふりがなを含む変化を見分ける", () => {
    const p = document.createElement("p");
    p.innerHTML = RUBY;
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

describe("rememberFinishedContents", () => {
  it("ふりがなの付いた要素の中身だけを、付け終わったものとして覚える", () => {
    document.body.innerHTML = `<p>${RUBY}</p><p>議案</p>`;
    rememberFinishedContents(document.querySelectorAll("p"));

    const [done, notYet] = document.querySelectorAll("p");
    expect(isFinishedContent(done.innerHTML)).toBe(true);
    expect(isFinishedContent(notYet.innerHTML)).toBe(false);
    // 文が足されたら、付け終わっていない
    expect(isFinishedContent(`${done.innerHTML}議案`)).toBe(false);
  });

  it("一部にしか付いていない要素は、付け終わったものにしない", () => {
    document.body.innerHTML = `<p>${RUBY}を<b>傍聴</b>する</p><p>${RUBY}をみる</p>`;
    rememberFinishedContents(document.querySelectorAll("p"));

    const [partly, done] = document.querySelectorAll("p");
    expect(isFinishedContent(partly.innerHTML)).toBe(false);
    expect(isFinishedContent(done.innerHTML)).toBe(true);
  });

  it("覚え直すと、前の中身は忘れる", () => {
    document.body.innerHTML = `<p>${RUBY}</p>`;
    const html = document.querySelector("p")?.innerHTML ?? "";
    rememberFinishedContents(document.querySelectorAll("p"));
    rememberFinishedContents([]);
    expect(isFinishedContent(html)).toBe(false);
  });
});

describe("watchMissingRuby", () => {
  let stop = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "<main><p>議会</p></main>";
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
    window.history.replaceState(null, "", "/");
    document.body.innerHTML = "";
  });

  /** 時間を進め、見直しを頼んだ回数を数える */
  const countRescans = (ms: number) => {
    const main = document.querySelector("main") as HTMLElement;
    const append = vi.spyOn(main, "append");
    vi.advanceTimersByTime(ms);
    const count = append.mock.calls.length;
    append.mockRestore();
    return count;
  };

  it("付いていなければ、画面ごとに 5 回まで頼む", () => {
    stop = watchMissingRuby(() => true);
    expect(countRescans(60_000)).toBe(5);
    window.history.replaceState(null, "", "/works?ward=1");
    expect(countRescans(60_000)).toBe(5);
  });

  it("付いている・止めている・漢字が無いときは頼まない", () => {
    stop = watchMissingRuby(() => false);
    expect(countRescans(10_000)).toBe(0);
    stop();
    stop = watchMissingRuby(() => true);
    const main = document.querySelector("main") as HTMLElement;
    main.innerHTML = `<p>${RUBY}</p>`;
    expect(lacksRuby()).toBe(false);
    expect(countRescans(10_000)).toBe(0);
    main.innerHTML = "<p>ひらがな</p>";
    expect(countRescans(10_000)).toBe(0);
  });
});
