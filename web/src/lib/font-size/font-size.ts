/**
 * 文字の大きさの切り替え（「大きく」）。
 *
 * html に data-font-size="large" を付けると、globals.css で文字の基準
 * （html の font-size）が 1.125 倍になる。Tailwind の文字・余白は rem なので一緒に大きくなる。
 * 選んだ大きさはブラウザ（localStorage）に覚えておく。
 */

export type FontSize = "normal" | "large";

export const FONT_SIZE_STORAGE_KEY = "font-size";

/** 保存された値を読む。知らない値・空は標準 */
export function parseFontSize(value: string | null | undefined): FontSize {
  return value === "large" ? "large" : "normal";
}

/**
 * 開いた直後（画面を描く前）に、覚えている大きさを html に付けるスクリプト。
 * 描いたあとで付けると、文字が一度小さく出てから大きくなって見える。
 */
export const FONT_SIZE_INIT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  FONT_SIZE_STORAGE_KEY
)})==="large")document.documentElement.dataset.fontSize="large"}catch(e){}`;
