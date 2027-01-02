"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import {
  stripRuby,
  subscribePageTranslation,
  watchPageTranslation,
} from "@/lib/translation/page-translation";
import { rubyfulClient } from "./index";
import {
  getRubyfulRetries,
  hasRubyfulLoadFailed,
  initRubyful,
  isRubySuspended,
  markRubyfulLoadFailed,
  RUBY_CHANGE_EVENT,
  retryRubyfulLoad,
} from "./init-rubyful";
import {
  addsRubyResult,
  requestRubyRescan,
  watchMissingRuby,
} from "./rubyful-rescan";
import "./styles.css";

/** オンにしてあれば付ける。ブラウザの翻訳で訳されているあいだは付けない */
function startRubyful() {
  if (!rubyfulClient.getIsEnabledFromStorage() || isRubySuspended()) return;
  initRubyful();
}

/** 届いても中身が違う（広告よけなどで差し替えられた）ときは、失敗として扱う */
function handleLoad() {
  if (window.RubyfulV2) startRubyful();
  else markRubyfulLoadFailed();
}

function stripMain() {
  const main = document.querySelector("main");
  if (main) stripRuby(main);
}

export function RubyfulInitializer() {
  // 部品は外のサービスから届くので、ふりがなを使う人だけが読み込む（/privacy に書いた約束）
  const [wanted, setWanted] = useState(false);
  // 読み込めなかったあとにまたオンにしたら、取り直す。同じ住所だと next/script が
  // 前の結果を使い回すので、# の後ろだけ変える（サーバーへの頼みは同じ）
  const [retries, setRetries] = useState(getRubyfulRetries);

  useEffect(() => {
    const want = () => {
      if (!rubyfulClient.getIsEnabledFromStorage()) return;
      setWanted(true);
      if (hasRubyfulLoadFailed()) setRetries(retryRubyfulLoad());
    };
    want();
    window.addEventListener(RUBY_CHANGE_EVENT, want);
    return () => window.removeEventListener(RUBY_CHANGE_EVENT, want);
  }, []);

  useEffect(() => {
    // 訳し始めた・オフにしたあとに遅れて付いたふりがなも外す
    const lateRuby = new MutationObserver((records) => {
      if (records.some(addsRubyResult)) stripMain();
    });
    const sync = () => {
      if (isRubySuspended()) {
        stripMain();
        lateRuby.observe(document.body, { childList: true, subtree: true });
        return;
      }
      lateRuby.disconnect();
      // 元の日本語に戻した・オンに戻したら、また付ける
      startRubyful();
      if (rubyfulClient.getIsEnabledFromStorage()) requestRubyRescan();
    };
    // 付け直したときに、もう訳されている・オフにしてあることもある
    // （そのときは知らせが来ない）
    if (isRubySuspended()) sync();
    const unsubscribe = subscribePageTranslation(sync);
    const stop = watchPageTranslation();
    window.addEventListener(RUBY_CHANGE_EVENT, sync);
    return () => {
      lateRuby.disconnect();
      window.removeEventListener(RUBY_CHANGE_EVENT, sync);
      stop();
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!wanted) return;
    return watchMissingRuby(
      () => rubyfulClient.getIsEnabledFromStorage() && !isRubySuspended()
    );
  }, [wanted]);

  if (!wanted) return null;
  return (
    <Script
      key={retries}
      src={`https://rubyful-v2.s3.ap-northeast-1.amazonaws.com/v2/rubyful.js?t=20250507022654${retries ? `#${retries}` : ""}`}
      strategy="afterInteractive"
      onLoad={handleLoad}
      onError={markRubyfulLoadFailed}
    />
  );
}
