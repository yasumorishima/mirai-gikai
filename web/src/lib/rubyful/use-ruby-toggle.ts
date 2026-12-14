import { useEffect, useState } from "react";
import { rubyfulClient } from "./index";
import { initRubyful } from "./init-rubyful";

const RUBY_CHANGE_EVENT = "rubyful-change";

/**
 * ルビ表示の切り替えロジックを管理するカスタムフック
 */
export function useRubyToggle() {
  const [rubyEnabled, setRubyEnabled] = useState(false);
  // 保存された設定を読むまではスイッチを見せない（開いた直後に左→右と動かさない）
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // LocalStorageから初期状態を取得
    setRubyEnabled(rubyfulClient.getIsEnabledFromStorage());
    setReady(true);
    // ヘッダーの 2 か所（幅で出し分け）を揃える
    const sync = (e: Event) =>
      setRubyEnabled((e as CustomEvent<boolean>).detail);
    window.addEventListener(RUBY_CHANGE_EVENT, sync);
    return () => window.removeEventListener(RUBY_CHANGE_EVENT, sync);
  }, []);

  const handleRubyToggle = (checked: boolean) => {
    setRubyEnabled(checked);
    window.dispatchEvent(
      new CustomEvent<boolean>(RUBY_CHANGE_EVENT, { detail: checked })
    );

    if (checked) {
      rubyfulClient.show();
      // スクリプトが読み込み済みなら、読み直さずにその場でふりがなを付ける
      if (initRubyful()) return;
    } else {
      rubyfulClient.hide();
    }
    // オフにしたとき（自動でふりがなを付ける監視を止めるため）と、
    // スクリプトがまだ無いときは読み直す
    window.location.reload();
  };

  return {
    rubyEnabled,
    ready,
    handleRubyToggle,
  };
}
