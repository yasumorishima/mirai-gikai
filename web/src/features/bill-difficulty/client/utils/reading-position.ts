/** 読んでいる所の目印にする要素（切り替わる文の箱と、その中の見出し） */
const ANCHOR_SELECTOR =
  "[data-difficulty-content], [data-difficulty-content] :is(h2, h3)";

export type ReadingPosition =
  | { index: number; count: number; top: number }
  /** 本文の中のスイッチを押したとき。押した物そのものを目印にする */
  | { element: Element; top: number };

/**
 * 上から順に並んだ位置から、読んでいる所に近い目印を選ぶ。
 * 画面の上端（ヘッダーの下）より下で最初に見えるもの。画面の中に無ければ、
 * 上へ通り過ぎた中でいちばん近いもの。
 */
export function pickAnchorIndex(
  tops: readonly number[],
  viewTop: number,
  viewBottom: number
): number | null {
  let passed: number | null = null;
  let visible: number | null = null;
  tops.forEach((top, i) => {
    if (top < viewTop) {
      if (passed === null || top > tops[passed]) passed = i;
    } else if (top < viewBottom) {
      if (visible === null || top < tops[visible]) visible = i;
    }
  });
  return visible ?? passed;
}

/** 畳んだ中などで描かれていないものは、目印にしない */
const anchors = () =>
  [...document.querySelectorAll<HTMLElement>(ANCHOR_SELECTOR)].filter((el) =>
    el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0
  );

/**
 * 切り替える前に、読んでいる所を覚える（ページの先頭にいるときは覚えない）。
 * 押したスイッチが本文の中にあれば、それを目印にする（ヘッダーのものは動かないので使えない）
 */
export function readReadingPosition(
  pressed: Element | null
): ReadingPosition | null {
  if (pressed?.closest("main")) {
    return { element: pressed, top: pressed.getBoundingClientRect().top };
  }
  if (window.scrollY <= 0) return null;
  const els = anchors();
  const tops = els.map((el) => el.getBoundingClientRect().top);
  const header = document.querySelector("header");
  const viewTop = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
  const index = pickAnchorIndex(tops, viewTop, window.innerHeight);
  if (index === null) return null;
  return { index, count: els.length, top: tops[index] };
}

/**
 * 文を入れ替えたあと、覚えた所を同じ高さに戻す。
 * 文の要素は作り直すので、ブラウザの位置合わせだけでは読んでいた所がずれる。
 * 目印の数が変わったら、どれが同じ所か分からないので動かさない。
 */
export function restoreReadingPosition(position: ReadingPosition) {
  let element: Element;
  if ("element" in position) {
    element = position.element;
    if (!element.isConnected) return;
  } else {
    const els = anchors();
    if (els.length !== position.count) return;
    element = els[position.index];
  }
  const moved = element.getBoundingClientRect().top - position.top;
  if (Math.abs(moved) >= 1) {
    window.scrollBy({ top: moved, behavior: "instant" });
  }
}
