"use client";

import Script from "next/script";
import { rubyfulClient } from "./index";
import { initRubyful } from "./init-rubyful";
import "./styles.css";

export function RubyfulInitializer() {
  return (
    <Script
      src="https://rubyful-v2.s3.ap-northeast-1.amazonaws.com/v2/rubyful.js?t=20250507022654"
      strategy="afterInteractive"
      onLoad={() => {
        if (!rubyfulClient.getIsEnabledFromStorage()) return;
        initRubyful();
      }}
    />
  );
}
