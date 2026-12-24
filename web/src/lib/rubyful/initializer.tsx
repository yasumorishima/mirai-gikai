"use client";

import Script from "next/script";
import { useEffect } from "react";
import {
  isPageTranslated,
  stripRuby,
  subscribePageTranslation,
  watchPageTranslation,
} from "@/lib/translation/page-translation";
import { rubyfulClient } from "./index";
import { initRubyful, markRubyfulLoadFailed } from "./init-rubyful";
import { addsRubyResult, requestRubyRescan } from "./rubyful-rescan";
import "./styles.css";

/** オンにしてあれば付ける。ブラウザの翻訳で訳されているあいだは付けない */
function startRubyful() {
  if (!rubyfulClient.getIsEnabledFromStorage() || isPageTranslated()) return;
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
  useEffect(() => {
    // 訳し始めたあとに遅れて付いたふりがなも外す
    const lateRuby = new MutationObserver((records) => {
      if (records.some(addsRubyResult)) stripMain();
    });
    const sync = () => {
      if (isPageTranslated()) {
        stripMain();
        lateRuby.observe(document.body, { childList: true, subtree: true });
        return;
      }
      lateRuby.disconnect();
      // 元の日本語に戻したら、また付ける
      startRubyful();
      if (rubyfulClient.getIsEnabledFromStorage()) requestRubyRescan();
    };
    // 付け直したときに、もう訳されていることもある（そのときは知らせが来ない）
    if (isPageTranslated()) sync();
    const unsubscribe = subscribePageTranslation(sync);
    const stop = watchPageTranslation();
    return () => {
      lateRuby.disconnect();
      stop();
      unsubscribe();
    };
  }, []);

  return (
    <Script
      src="https://rubyful-v2.s3.ap-northeast-1.amazonaws.com/v2/rubyful.js?t=20250507022654"
      strategy="afterInteractive"
      onLoad={handleLoad}
      onError={markRubyfulLoadFailed}
    />
  );
}
