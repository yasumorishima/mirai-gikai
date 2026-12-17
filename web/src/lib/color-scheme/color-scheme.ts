/**
 * 画面の明るさの切り替え（ライト／ダーク）。
 *
 * html に class="dark" を付けると、globals.css の .dark で色の値が入れ替わる。
 * 始めはいつもライト（端末がダークでも合わせない）。読む人が選んだほうを
 * ブラウザ（localStorage）に覚えておく。
 */

export type ColorScheme = "light" | "dark";

export const COLOR_SCHEME_STORAGE_KEY = "color-scheme";

/** 保存された値を読む。知らない値・空はライト */
export function parseColorScheme(
  value: string | null | undefined
): ColorScheme {
  return value === "dark" ? "dark" : "light";
}

/**
 * 開いた直後（画面を描く前）に、覚えている明るさを html に付けるスクリプト。
 * 描いたあとで付けると、白い画面が一瞬出てから暗くなって見える。
 */
export const COLOR_SCHEME_INIT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  COLOR_SCHEME_STORAGE_KEY
)})==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}`;

/**
 * 印刷するときはライトにする（ダークのまま刷ると、背景は刷られず明るい字だけが残って読めない）。
 * 刷り終わったら元に戻す。開いた直後に、beforeprint / afterprint に付けておく。
 */
export const PRINT_LIGHT_SCRIPT = `try{window.addEventListener("beforeprint",function(){var h=document.documentElement;if(h.classList.contains("dark")){h.classList.remove("dark");h.style.colorScheme="light";h.dataset.printDark="1"}});window.addEventListener("afterprint",function(){var h=document.documentElement;if(h.dataset.printDark){h.classList.add("dark");h.style.colorScheme="dark";delete h.dataset.printDark}})}catch(e){}`;
