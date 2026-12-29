import { GoogleAnalytics } from "@next/third-parties/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { ReactNode } from "react";
import { HashHistory } from "@/components/hash-history";
import { Header } from "@/components/header";
import { AuthGate } from "@/components/layouts/auth-gate";
import { Footer } from "@/components/layouts/footer/footer";
import { FooterDisclaimer } from "@/components/layouts/footer/footer-disclaimer";
import { MainLayout } from "@/components/layouts/main-layout";
import { siteConfig } from "@/config/site.config";
import { env } from "@/lib/env";
import { RubyfulInitializer } from "@/lib/rubyful";
import { SKIP_LINK_LABEL } from "@/lib/translation/page-translation";

export default function MainGroupLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      <SpeedInsights />
      {env.analytics.gaTrackingId && (
        <GoogleAnalytics gaId={env.analytics.gaTrackingId} />
      )}
      <RubyfulInitializer />
      <HashHistory />
      {/* 匿名ログインは AI チャット・インタビューだけが使う */}
      {(siteConfig.features.aiChat || siteConfig.features.aiInterview) && (
        <AuthGate />
      )}

      <MainLayout>
        {/* キーボードで操作する人が、ヘッダーのボタンを飛ばして本文へ行けるように。押すまで見えない */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-bold focus:text-primary-accent focus:shadow-md"
        >
          {SKIP_LINK_LABEL}
        </a>
        <Header />
        {/* 「本文へ移動」で移ったとき、本文のまわりに枠を出して、移ったことを目でも分かるように（マウスで押したときは出ない） */}
        {/* どのページも、スマホでは浮かせた 2 行のヘッダーの分（pt-40 など）を上に空けている。
            帯を画面の端に付けて細くした分（1.5rem）を、ここでまとめて詰める */}
        <main
          id="main-content"
          tabIndex={-1}
          className="max-md:-mt-6 big-text:max-md:mt-0 print:max-md:mt-0 min-h-dvh md:min-h-[calc(100dvh-96px)] print:min-h-0 bg-mirai-surface outline-none focus-visible:outline-solid focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-mirai-focus"
        >
          {children}
        </main>
        <Footer disclaimer={<FooterDisclaimer />} />
      </MainLayout>
    </>
  );
}
