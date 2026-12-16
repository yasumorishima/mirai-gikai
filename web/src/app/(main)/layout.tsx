import { GoogleAnalytics } from "@next/third-parties/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { AuthGate } from "@/components/layouts/auth-gate";
import { Footer } from "@/components/layouts/footer/footer";
import { FooterDisclaimer } from "@/components/layouts/footer/footer-disclaimer";
import { MainLayout } from "@/components/layouts/main-layout";
import { RouteSlot } from "@/components/layouts/route-slot";
import { siteConfig } from "@/config/site.config";
import { env } from "@/lib/env";
import { RubyfulInitializer } from "@/lib/rubyful";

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
      {/* 匿名ログインは AI チャット・インタビューだけが使う */}
      {(siteConfig.features.aiChat || siteConfig.features.aiInterview) && (
        <AuthGate />
      )}

      <MainLayout>
        <Header />
        <main className="min-h-dvh md:min-h-[calc(100dvh-96px)] bg-mirai-surface">
          <RouteSlot>{children}</RouteSlot>
        </main>
        <Footer disclaimer={<FooterDisclaimer />} />
      </MainLayout>
    </>
  );
}
