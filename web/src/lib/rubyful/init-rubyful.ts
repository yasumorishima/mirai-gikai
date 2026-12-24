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

export function isRubyfulStarted(): boolean {
  return initialized;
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
    isPageTranslated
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
