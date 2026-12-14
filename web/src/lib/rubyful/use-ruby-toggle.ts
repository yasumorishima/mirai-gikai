import { useEffect, useState } from "react";
import { rubyfulClient } from "./index";
import { initRubyful } from "./init-rubyful";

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
  }, []);

  const handleRubyToggle = (checked: boolean) => {
    setRubyEnabled(checked);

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
