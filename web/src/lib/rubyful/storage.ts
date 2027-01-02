/**
 * Rubyful LocalStorage utilities
 * ルビ表示設定の永続化を管理
 */

const STORAGE_KEY = "rubyful-enabled";

/** ふりがなを付ける人の印（html に付ける） */
export const SAVED_RUBY_ATTR = "data-saved-ruby";

/** 画面を描く前に印を付け、スイッチを初めから「入」の見た目にする（globals.css） */
export const SAVED_RUBY_INIT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY
)})==="true")document.documentElement.setAttribute(${JSON.stringify(
  SAVED_RUBY_ATTR
)},"")}catch(e){}`;

/**
 * LocalStorageからルビ表示設定を取得
 */
export function getRubyEnabledFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  // 保存を全部止めているブラウザでは、読むだけで例外になる（ページごと落とさない）
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * LocalStorageにルビ表示設定を保存
 */
export function setRubyEnabledToStorage(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, enabled.toString());
  } catch {
    // 覚えておけないだけなので、そのまま続ける
  }
}
