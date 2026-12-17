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
 * 印刷の前後にすること。開いた直後に、beforeprint / afterprint に付けておく。
 * - ライトにする（ダークのまま刷ると、背景は刷られず明るい字だけが残って読めない）
 * - 閉じている欄（会派の賛否の一覧など）を開く（閉じたままだと中身が紙に出ない）
 * 刷り終わったら、どちらも元に戻す。
 */
export const PRINT_SCRIPT = `try{window.addEventListener("beforeprint",function(){var h=document.documentElement;if(h.classList.contains("dark")){h.classList.remove("dark");h.style.colorScheme="light";h.dataset.printDark="1"}try{document.querySelectorAll("details:not([open])").forEach(function(d){d.open=true;d.dataset.printOpened="1"})}catch(e){}});window.addEventListener("afterprint",function(){var h=document.documentElement;if(h.dataset.printDark){h.classList.add("dark");h.style.colorScheme="dark";delete h.dataset.printDark}try{document.querySelectorAll("details[data-print-opened]").forEach(function(d){d.open=false;delete d.dataset.printOpened})}catch(e){}})}catch(e){}`;
