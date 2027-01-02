import { isPageTranslated } from "@/lib/translation/page-translation";
import { createBatchRubyFetch } from "./batch-ruby-fetch";
import { rubyTargetSelector } from "./ruby-target-selector";
import { isFinishedContent } from "./rubyful-rescan";
import { observeRubyTightening } from "./tighten-ruby";

/**
 * Rubyful V2 を起動する（1 ページにつき 1 回だけ）。
 *
 * 以前はページを開いたときにオンの場合しか起動せず、オンに切り替えると
 * ページを読み直していた。読み直すとスイッチが「右→左→右」と動いて見える
 * ため、スクリプトが読み込み済みならその場で起動する。
 */

declare global {
  interface Window {
    RubyfulV2?: {
      init: (config: {
        selector: string;
        defaultDisplay: boolean;
        observeChanges?: boolean;
        styles?: object;
      }) => void;
    };
  }
}

/** スクリプトを読み込めなかったことを、付くのを待っているスイッチに知らせる */
export const RUBYFUL_LOAD_FAILED_EVENT = "rubyful-load-failed";

let initialized = false;
let loadFailed = false;

/** スクリプトを読み込めなかった（待っていても届かない） */
export function markRubyfulLoadFailed(): void {
  loadFailed = true;
  window.dispatchEvent(new Event(RUBYFUL_LOAD_FAILED_EVENT));
}

export function hasRubyfulLoadFailed(): boolean {
  return loadFailed;
}

let retries = 0;

/** 取り直した回数（next/script の控えと同じく、ページを読み直すまで残す） */
export function getRubyfulRetries(): number {
  return retries;
}

/** もう一度読み込むために、読み込めなかった印を消して、新しい番号を返す */
export function retryRubyfulLoad(): number {
  loadFailed = false;
  retries += 1;
  return retries;
}

/** スイッチでオン・オフを切り替えた知らせ（detail はオンなら true） */
export const RUBY_CHANGE_EVENT = "rubyful-change";

let turnedOff = false;

/**
 * オン・オフを切り替えて、ヘッダーのスイッチ（2 か所）と RubyfulInitializer に
 * 知らせる。Rubyful には止める手段が無いので、オフのあいだは問い合わせに空を返し、
 * 付いているふりがなは RubyfulInitializer が外す（ページは読み直さない）
 */
export function announceRubyChange(enabled: boolean): void {
  turnedOff = !enabled;
  window.dispatchEvent(
    new CustomEvent<boolean>(RUBY_CHANGE_EVENT, { detail: enabled })
  );
}

/** ふりがなを付けるのを止めているか（オフにした・ブラウザの翻訳で訳されている） */
export function isRubySuspended(): boolean {
  return turnedOff || isPageTranslated();
}

/** 起動できたら true。スクリプトがまだ無いときは false */
export function initRubyful(): boolean {
  if (typeof window === "undefined" || !window.RubyfulV2) return false;
  if (initialized) return true;
  initialized = true;
  const selector = rubyTargetSelector(
    typeof CSS !== "undefined" && CSS.supports("selector(:is(a):not(:is(b) *))")
  );
  // Rubyful は送り方を変えられないので、fetch の所でふりがなの問い合わせだけをまとめる
  window.fetch = createBatchRubyFetch(
    window.fetch.bind(window),
    isFinishedContent,
    isRubySuspended
  );
  window.RubyfulV2.init({
    selector,
    defaultDisplay: true,
    observeChanges: true,
    styles: {
      toggleButtonClass: "ruby-button",
    },
  });
  // ふりがなが字より長い所で、字の間が空かないようにする
  observeRubyTightening(selector);
  return true;
}
