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

let initialized = false;

/** 起動できたら true。スクリプトがまだ無いときは false */
export function initRubyful(): boolean {
  if (typeof window === "undefined" || !window.RubyfulV2) return false;
  if (initialized) return true;
  initialized = true;
  window.RubyfulV2.init({
    selector:
      "main p, main h1, main h2, main h3, main h4, main h5, main h6, main li, main td, main th, main span, main a",
    defaultDisplay: true,
    observeChanges: true,
    styles: {
      toggleButtonClass: "ruby-button",
    },
  });
  // ふりがなが字より長い所で、字の間が空かないようにする
  observeRubyTightening();
  return true;
}
