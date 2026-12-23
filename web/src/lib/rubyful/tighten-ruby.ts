/**
 * ふりがなが字より長い所で、字の間が空かないようにする。
 *
 * <ruby> は、ふりがなが字より長いと字の箱を広げる。「中（ちゅう）」は 1 字に
 * 3 字のふりがなが付くので、「閉会 中」のように語の途中が空いて見える
 * （Chrome は ruby-overhang に対応していない）。そこで、
 *
 * 1. 字より長いふりがなを持つ <ruby> は、すぐ隣の <ruby> とまとめる
 *    （「閉会」「中」→「閉会中」）。まとめた語は行の途中で割らない
 * 2. それでも余るぶんは、ふりがなを隣の（ふりがなの無い）字の上に
 *    はみ出させる（<rt> の左右を詰める）
 */

import { fixRubyReadings } from "./fix-ruby-reading";
import {
  addsRubyResult,
  rememberFinishedContents,
  requestRubyRescan,
} from "./rubyful-rescan";

/** まとめた語の字の数の上限（長いと行に入りきらない） */
export const MAX_MERGED_BASE_LENGTH = 6;

/** 1px 以下の差は気にしない（字の幅の端数） */
const OVERHANG_EPSILON_PX = 1;

/** 字とふりがなの幅を測る（テストでは差し替える） */
export type RubyMeasure = {
  base: (ruby: HTMLElement) => number;
  annotation: (ruby: HTMLElement) => number;
  /** ふりがな（<rt>）の字の大きさ。<rt> の余白の em はこれが基準 */
  annotationFontSize: (ruby: HTMLElement) => number;
};

/**
 * ふりがなの余りを、左右のどちらにはみ出させるか（em）。
 * 隣が <ruby> の側には出さない（ふりがな同士が重なる）。
 */
export function planOverhang(
  overPx: number,
  fontSizePx: number,
  canStart: boolean,
  canEnd: boolean
): { start: number; end: number } {
  const sides = (canStart ? 1 : 0) + (canEnd ? 1 : 0);
  if (overPx <= OVERHANG_EPSILON_PX || sides === 0 || fontSizePx <= 0) {
    return { start: 0, end: 0 };
  }
  const each = overPx / sides / fontSizePx;
  return { start: canStart ? each : 0, end: canEnd ? each : 0 };
}

const isRuby = (node: Node | null): node is HTMLElement =>
  node instanceof HTMLElement && node.tagName === "RUBY";

/** ここを越えて隣を探さない（行の外は横に並ばない） */
const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "LI",
  "UL",
  "OL",
  "DL",
  "DT",
  "DD",
  "TD",
  "TH",
  "TR",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "SECTION",
  "ARTICLE",
  "MAIN",
  "HEADER",
  "FOOTER",
  "NAV",
  "FORM",
  "BUTTON",
  "BODY",
]);

/** 字の無い所（空の文字・<wbr>） */
const isBlank = (n: Node) =>
  (n.nodeType === Node.TEXT_NODE && (n.textContent ?? "") === "") ||
  (n instanceof HTMLElement && n.tagName === "WBR");

/** 字の無い所を飛ばした、すぐ隣のもの */
function visibleSibling(node: Node, dir: "prev" | "next"): Node | null {
  const step = (n: Node) =>
    dir === "prev" ? n.previousSibling : n.nextSibling;
  let s = step(node);
  while (s && isBlank(s)) s = step(s);
  return s;
}

/**
 * その向きのすぐ隣が、ふりがなのある字か。
 * <span> の端にある語は、外側の隣まで見る（「<span>教育</span>」など）。
 */
export function neighborHasRuby(ruby: HTMLElement, dir: "prev" | "next") {
  let node: Node = ruby;
  let sibling = visibleSibling(node, dir);
  while (!sibling) {
    const parent = node.parentElement;
    if (!parent || BLOCK_TAGS.has(parent.tagName)) return false;
    node = parent;
    sibling = visibleSibling(node, dir);
  }
  // 隣が要素なら、こちら側の端にある字を見る
  let edge: Node | null = sibling;
  while (edge instanceof HTMLElement && edge.tagName !== "RUBY") {
    const el: HTMLElement = edge;
    const inner = dir === "prev" ? el.lastChild : el.firstChild;
    // 端の空の文字・<wbr> は飛ばす
    edge = inner && isBlank(inner) ? visibleSibling(inner, dir) : inner;
  }
  return isRuby(edge);
}

const annotationOf = (ruby: HTMLElement) => ruby.querySelector("rt");

/** <ruby> の中の、ふりがなでない字 */
export function rubyBaseText(ruby: HTMLElement): string {
  return [...ruby.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent ?? "")
    .join("");
}

/** b を a の後ろにつなげる（字・ふりがな・読み上げの名前） */
function mergeInto(a: HTMLElement, b: HTMLElement) {
  const rt = annotationOf(a);
  const brt = annotationOf(b);
  if (!rt || !brt) return;
  rt.before(document.createTextNode(rubyBaseText(b)));
  rt.textContent = (rt.textContent ?? "") + (brt.textContent ?? "");
  const label = `${a.getAttribute("aria-label") ?? ""}${b.getAttribute("aria-label") ?? ""}`;
  if (label) a.setAttribute("aria-label", label);
  a.style.whiteSpace = "nowrap";
  b.remove();
}

const canMerge = (a: HTMLElement, b: HTMLElement) =>
  annotationOf(a) != null &&
  annotationOf(b) != null &&
  rubyBaseText(a).length + rubyBaseText(b).length <= MAX_MERGED_BASE_LENGTH;

/** root の中の <ruby> を詰める。何度呼んでも同じ結果になる */
export function tightenRuby(root: ParentNode, measure: RubyMeasure): void {
  const over = (r: HTMLElement) => measure.annotation(r) - measure.base(r);

  for (const ruby of [...root.querySelectorAll<HTMLElement>("ruby")]) {
    if (!ruby.isConnected || !annotationOf(ruby)) continue;
    let current = ruby;
    while (over(current) > OVERHANG_EPSILON_PX) {
      const prev = current.previousSibling;
      const next = current.nextSibling;
      if (isRuby(prev) && canMerge(prev, current)) {
        mergeInto(prev, current);
        current = prev;
      } else if (isRuby(next) && canMerge(current, next)) {
        mergeInto(current, next);
      } else {
        break;
      }
    }
  }

  for (const ruby of root.querySelectorAll<HTMLElement>("ruby")) {
    const rt = annotationOf(ruby);
    if (!rt) continue;
    const { start, end } = planOverhang(
      over(ruby),
      measure.annotationFontSize(ruby),
      !neighborHasRuby(ruby, "prev"),
      !neighborHasRuby(ruby, "next")
    );
    rt.style.marginInlineStart = start ? `-${start.toFixed(3)}em` : "";
    rt.style.marginInlineEnd = end ? `-${end.toFixed(3)}em` : "";
  }
}

/** ブラウザで字の幅を測る（同じ字と書体は一度だけ測る） */
export function createBrowserRubyMeasure(): RubyMeasure & {
  dispose: () => void;
} {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0";
  document.body.append(probe);
  const cache = new Map<string, number>();
  const width = (el: Element, text: string) => {
    const cs = getComputedStyle(el);
    // まとめた font は、ブラウザによって空で返るので、1 つずつ読む
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const key = `${font}|${cs.letterSpacing}|${text}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    probe.style.font = font;
    probe.style.letterSpacing = cs.letterSpacing;
    probe.textContent = text;
    const w = probe.getBoundingClientRect().width;
    cache.set(key, w);
    return w;
  };
  return {
    base: (ruby) => width(ruby, rubyBaseText(ruby)),
    annotation: (ruby) => {
      const rt = annotationOf(ruby);
      return rt ? width(rt, rt.textContent ?? "") : 0;
    },
    annotationFontSize: (ruby) => {
      const rt = annotationOf(ruby);
      return rt ? Number.parseFloat(getComputedStyle(rt).fontSize) : 0;
    },
    dispose: () => probe.remove(),
  };
}

let observing = false;

/**
 * ふりがなが付くたび（ページを移ったとき・文が入れ替わったときも）に詰める。
 * 1 ページにつき 1 回呼ぶ。
 *
 * @param targetSelector Rubyful に渡した、ふりがなを付ける要素の選び方
 */
export function observeRubyTightening(targetSelector: string): void {
  if (observing || typeof window === "undefined") return;
  observing = true;
  let timer: number | undefined;
  const options = { childList: true, subtree: true };
  const observer = new MutationObserver((records) => {
    // Rubyful がふりがなを書き込んだら、途中で捨てた変化を拾うよう見直させる
    if (records.some(addsRubyResult)) requestRubyRescan();
    schedule();
  });
  const run = () => {
    timer = undefined;
    // 詰めるときの書き換え（まとめる・測る）で、また呼ばれないようにする
    observer.disconnect();
    const measure = createBrowserRubyMeasure();
    try {
      for (const main of document.querySelectorAll("main")) {
        // 読みの長さで詰め方が変わるので、先に読みを直す
        fixRubyReadings(main);
        tightenRuby(main, measure);
      }
    } finally {
      measure.dispose();
      rememberFinishedContents(document.querySelectorAll(targetSelector));
      observer.observe(document.body, options);
    }
  };
  // ふりがなは少しずつ付くので、落ち着いてからまとめて詰める。
  // 画面がずっと動いていても、1 秒たったら一度は詰める
  let firstAt = 0;
  function schedule() {
    const now = Date.now();
    if (timer === undefined) firstAt = now;
    else window.clearTimeout(timer);
    timer = window.setTimeout(run, now - firstAt > 1000 ? 0 : 150);
  }
  observer.observe(document.body, options);
  schedule();
  // 書体を読み終えると字の幅が変わるので、そのあとにも詰め直す
  void document.fonts?.ready.then(schedule);
}
