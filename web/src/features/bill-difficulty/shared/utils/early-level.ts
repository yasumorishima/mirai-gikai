import { DIFFICULTY_VIEW_COOKIE_NAME } from "../types";

/** 「詳しく」の人の印（html に付ける。動き始めたら外す） */
export const EARLY_LEVEL_ATTR = "data-early-level";

/**
 * ためたページは誰にも同じなので、「詳しく」のスイッチは初め「切」で届く。
 * 画面を描く前に cookie を見て html に印を付け、CSS で「入」の見た目にしておく（globals.css）
 */
export const EARLY_LEVEL_INIT_SCRIPT = `try{if(/(^|; )${DIFFICULTY_VIEW_COOKIE_NAME}=hard(;|$)/.test(document.cookie))document.documentElement.setAttribute(${JSON.stringify(
  EARLY_LEVEL_ATTR
)},"hard")}catch(e){}`;
