// フォントは npm パッケージ（@fontsource、SIL Open Font License 1.1）から同梱する。
// next/font/google はビルド中に Google Fonts から取得するため、取得に失敗するとビルドが止まる
// （Noto Sans JP は文字の範囲ごとに100以上のファイルに分かれていて、失敗しやすい）。
// CSS 変数 --font-noto-sans-jp / --font-lexend-giga は globals.css の :root で定義している。
// 日本語は、1 組で全部の太さを出せる版（Variable）を使う。太さごとに分けると、
// 文字の範囲の指定（CSS）と文字のファイルを太さの数だけ読み込むことになる。
import "@fontsource-variable/noto-sans-jp";
import "@fontsource/lexend-giga/400.css";
import "@fontsource/lexend-giga/500.css";
import "@fontsource/lexend-giga/700.css";
import "@fontsource/lexend-giga/800.css";
import "@fontsource/lexend-giga/900.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import NextTopLoader from "nextjs-toploader";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site.config";
import { EARLY_LEVEL_INIT_SCRIPT } from "@/features/bill-difficulty/shared/utils/early-level";
import {
  COLOR_SCHEME_INIT_SCRIPT,
  PRINT_SCRIPT,
} from "@/lib/color-scheme/color-scheme";
import { EARLY_PRESS_SCRIPT } from "@/lib/early-press/early-press";
import { EarlyPressReplay } from "@/lib/early-press/early-press-replay";
import { ScriptFailedNotice } from "@/lib/early-press/script-failed-notice";
import { env } from "@/lib/env";
import { FONT_SIZE_INIT_SCRIPT } from "@/lib/font-size/font-size";
import { OfflineGuard } from "@/lib/offline/offline-guard";
import { SAVED_RUBY_INIT_SCRIPT } from "@/lib/rubyful/storage";
import { FEED_ALTERNATES, OG_IMAGE } from "@/lib/seo/page-metadata";

const isDev = process.env.NODE_ENV === "development";

export const metadata: Metadata = {
  metadataBase: new URL(env.webUrl),
  title: siteConfig.siteName,
  description: siteConfig.siteDescription,
  keywords: [...siteConfig.keywords],
  icons: {
    icon: isDev
      ? "/icons/pwa/icon_dev_192_v3.png"
      : "/icons/pwa/icon_android_192.png",
    apple: "/icons/pwa/icon_ios.png",
  },
  manifest: "/manifest.json",
  alternates: { types: FEED_ALTERNATES },
  openGraph: {
    title: siteConfig.siteName,
    description: siteConfig.siteDescription,
    images: [OG_IMAGE],
    siteName: siteConfig.siteName,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.siteName,
    description: siteConfig.siteDescription,
    images: [OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 指で広げて拡大できるようにする（maximumScale: 1 だと Android で拡大できない）
  /** globals.css の --mirai-header（上の帯）と揃えること（FORK_GUIDELINES 4. カラーテーマの変更） */
  themeColor: "#0c2f55",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    // 文字の大きさ・明るさの印は、開いた直後のスクリプトが html に付ける
    <html lang="ja" suppressHydrationWarning>
      <head>
        {/* 画面を描く前に、覚えている文字の大きさを付ける（next/script の beforeInteractive は描いたあとになる） */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: FONT_SIZE_INIT_SCRIPT }}
        />
        {/* 同じく、「詳しく」の人のスイッチを、描く前に「入」の見た目にする */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: EARLY_LEVEL_INIT_SCRIPT }}
        />
        {/* 同じく、ふりがなを付ける人のスイッチを「入」の見た目にする */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: SAVED_RUBY_INIT_SCRIPT }}
        />
        {/* 同じく、覚えている明るさ（ダーク）を描く前に付ける */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_INIT_SCRIPT }}
        />
        {/* 印刷するときはライトにする（刷り終わったら戻す） */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: PRINT_SCRIPT }}
        />
        {/* ページのスクリプトが届く前に押したボタンを覚えておく（EarlyPressReplay が押し直す） */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: EARLY_PRESS_SCRIPT }}
        />
      </head>
      <body className="font-sans antialiased bg-mirai-surface-light">
        {/* 色は globals.css の --mirai-loader（ダークでは明るい青、スマホの幅では黄） */}
        <NextTopLoader showSpinner={false} color="var(--mirai-loader)" />
        {children}
        <EarlyPressReplay />
        <ScriptFailedNotice />
        <OfflineGuard />
      </body>
    </html>
  );
}
