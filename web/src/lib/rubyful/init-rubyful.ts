import { rubyTargetSelector } from "./ruby-target-selector";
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
      /** 起動後の本体。processedElements は「付けた要素 → 付けたときの中身」 */
      getInstance?: () => { processedElements?: Map<Element, string> };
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
    selector: rubyTargetSelector(
      typeof CSS !== "undefined" &&
        CSS.supports("selector(:is(a):not(:is(b) *))")
    ),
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
