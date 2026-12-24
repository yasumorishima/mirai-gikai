import { useEffect, useRef, useState } from "react";
import { useDismissOnScroll } from "@/hooks/use-dismiss-on-scroll";
import { rubyfulClient } from "./index";
import {
  hasRubyfulLoadFailed,
  initRubyful,
  isRubyfulStarted,
  RUBYFUL_LOAD_FAILED_EVENT,
} from "./init-rubyful";

const RUBY_CHANGE_EVENT = "rubyful-change";

/**
 * ふりがなは外のサービスに問い合わせて付くので 1〜数秒かかる（サービスが
 * 混んでいるともっとかかる）。そのあいだ「付けています」と出し、付いたら
 * （または待ちすぎたら）消す
 */
const RUBY_WAIT_LIMIT_MS = 45000;
/** 付け終わった（付けられなかった）知らせを出しておく時間 */
const NOTICE_MS = 3000;
/** オンに切り替えて読み直したことを、読み直したあとのページに伝える印 */
const JUST_ENABLED_KEY = "rubyful-just-enabled";

export type RubyNotice = "done" | "failed" | null;

/** 自動で付いたふりがなが本文にあるか（手で付けたもの data-manual-ruby は除く） */
function hasAutoRuby(): boolean {
  return document.querySelector("main rt:not([data-manual-ruby])") !== null;
}

/**
 * ルビ表示の切り替えロジックを管理するカスタムフック
 */
export function useRubyToggle() {
  const [rubyEnabled, setRubyEnabled] = useState(false);
  // 保存された設定を読むまではスイッチを見せない（開いた直後に左→右と動かさない）
  const [ready, setReady] = useState(false);
  // ふりがなを付けている途中か（押してから付くまで、動いていると分かるように）
  const [applying, setApplying] = useState(false);
  // 押してオンにしたときだけ、終わりに「付けました／付けられませんでした」と知らせる
  // （オンのままページを開くたびには出さない。字の無いページで「失敗」と出さないため）
  const [notice, setNotice] = useState<RubyNotice>(null);
  const announceRef = useRef(false);

  useEffect(() => {
    // LocalStorageから初期状態を取得
    const enabled = rubyfulClient.getIsEnabledFromStorage();
    setRubyEnabled(enabled);
    // オンで開いた（オンに切り替えて読み直した）ときも、付くまでは知らせる
    if (enabled && !hasAutoRuby()) setApplying(true);
    if (sessionStorage.getItem(JUST_ENABLED_KEY)) {
      sessionStorage.removeItem(JUST_ENABLED_KEY);
      announceRef.current = enabled;
    }
    setReady(true);
    // ヘッダーの 2 か所（幅で出し分け）を揃える
    const sync = (e: Event) => {
      const next = (e as CustomEvent<boolean>).detail;
      setRubyEnabled(next);
      // 付くのを待っている途中でオフにしたら、待つのをやめる
      if (!next) {
        setApplying(false);
        announceRef.current = false;
      }
    };
    window.addEventListener(RUBY_CHANGE_EVENT, sync);
    return () => window.removeEventListener(RUBY_CHANGE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!applying) return;
    const finish = (result: "done" | "failed") => {
      setApplying(false);
      if (announceRef.current) setNotice(result);
      announceRef.current = false;
    };
    if (hasAutoRuby()) {
      finish("done");
      return;
    }
    if (hasRubyfulLoadFailed()) {
      finish("failed");
      return;
    }
    const onLoadFailed = () => finish("failed");
    window.addEventListener(RUBYFUL_LOAD_FAILED_EVENT, onLoadFailed);
    const observer = new MutationObserver(() => {
      if (hasAutoRuby()) finish("done");
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = window.setTimeout(() => finish("failed"), RUBY_WAIT_LIMIT_MS);
    return () => {
      window.removeEventListener(RUBYFUL_LOAD_FAILED_EVENT, onLoadFailed);
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [applying]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // スクロールして本文を読み始めたら、終わりの知らせは閉じる（本文に重ねたままにしない）。
  // 「付けています」は付け終わるまで出しておく
  useDismissOnScroll(notice !== null, () => setNotice(null));

  const handleRubyToggle = (checked: boolean) => {
    setRubyEnabled(checked);
    window.dispatchEvent(
      new CustomEvent<boolean>(RUBY_CHANGE_EVENT, { detail: checked })
    );

    if (checked) {
      announceRef.current = true;
      setNotice(null);
      setApplying(true);
      rubyfulClient.show();
      // スクリプトが読み込み済みなら、読み直さずにその場でふりがなを付ける
      if (initRubyful()) return;
      // まだ届いていないだけなら、届いたときに付く（RubyfulInitializer の onLoad）。
      // 読み直すと、読んでいた所や開いた折りたたみが元に戻ってしまう
      if (!hasRubyfulLoadFailed()) return;
      sessionStorage.setItem(JUST_ENABLED_KEY, "1");
    } else {
      rubyfulClient.hide();
      // まだ付け始めていなければ、止める監視も外すふりがなも無い
      if (!isRubyfulStarted()) return;
    }
    // オフにしたとき（自動でふりがなを付ける監視を止めるため）と、
    // スクリプトを読み込めなかったときは読み直す
    window.location.reload();
  };

  return {
    rubyEnabled,
    ready,
    applying,
    notice,
    handleRubyToggle,
  };
}
