/**
 * ブラウザの翻訳（Chrome・Edge・Safari など）でページが訳されているかを見る。
 *
 * ふりがなを付けたまま翻訳すると、字とふりがなが別々に訳されて文がこわれる
 * （「28路線を市道にし」が「.本book道copper」になった）。訳されていると
 * 分かったら html に印を付け、ふりがなを外す（印は CSS でも使う）。
 */

/** 「本文へ移動」のリンク。どのページにもあり、文が変わらないので、訳されたかの目印にする */
export const SKIP_LINK_LABEL = "本文へ移動";
const SKIP_LINK = 'a[href="#main-content"]';

/** 訳されているときに html に付ける印 */
const TRANSLATED_ATTRIBUTE = "data-translated";
const TRANSLATION_CHANGE_EVENT = "page-translation-change";

/** 翻訳の仕組みが残した跡から、訳されているかを判定する */
export function detectPageTranslation(doc: Document): boolean {
  const { classList } = doc.documentElement;
  // Google 翻訳（Chrome）
  if (
    classList.contains("translated-ltr") ||
    classList.contains("translated-rtl")
  ) {
    return true;
  }
  const skipLink = doc.querySelector(SKIP_LINK);
  if (!skipLink) return false;
  // Edge や Safari など、html に印の付かないものは、文が変わったかで見る
  // 拡張機能がふりがなを付けただけのときは、訳したとは見ない
  const copy = skipLink.cloneNode(true) as Element;
  for (const reading of copy.querySelectorAll("rt, rp")) reading.remove();
  const label = copy.textContent?.trim();
  return Boolean(label) && label !== SKIP_LINK_LABEL;
}

/**
 * 付いているふりがなを外して、元の文に戻す。
 * 訳さない所（translate="no"）と、手で付けたもの（React が持つ要素）はそのまま
 */
export function stripRuby(root: ParentNode): void {
  const parents = new Set<Node>();
  for (const ruby of root.querySelectorAll('ruby:not([translate="no"] *)')) {
    if (ruby.querySelector("rt[data-manual-ruby]")) continue;
    if (ruby.parentNode) parents.add(ruby.parentNode);
    for (const reading of ruby.querySelectorAll("rt, rp")) reading.remove();
    ruby.replaceWith(ruby.textContent ?? "");
  }
  // 字ごとに分かれた文を 1 つにつなぐ（分かれたままだと、語ごとに訳されてしまう）
  for (const parent of parents) parent.normalize();
}

export function isPageTranslated(): boolean {
  return document.documentElement.hasAttribute(TRANSLATED_ATTRIBUTE);
}

export function subscribePageTranslation(listener: () => void): () => void {
  window.addEventListener(TRANSLATION_CHANGE_EVENT, listener);
  return () => window.removeEventListener(TRANSLATION_CHANGE_EVENT, listener);
}

/** 訳された・元に戻された のを見張り、印と知らせを出す。返り値を呼ぶと止まる */
export function watchPageTranslation(): () => void {
  const update = () => {
    const translated = detectPageTranslation(document);
    if (translated === isPageTranslated()) return;
    document.documentElement.toggleAttribute(TRANSLATED_ATTRIBUTE, translated);
    window.dispatchEvent(new Event(TRANSLATION_CHANGE_EVENT));
  };
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  const skipLink = document.querySelector(SKIP_LINK);
  if (skipLink) {
    observer.observe(skipLink, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
  update();
  return () => observer.disconnect();
}
