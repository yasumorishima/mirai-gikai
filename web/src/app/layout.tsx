// フォントは npm パッケージ（@fontsource、SIL Open Font License 1.1）から同梱する。
// next/font/google はビルド中に Google Fonts から取得するため、取得に失敗するとビルドが止まる
// （Noto Sans JP は文字の範囲ごとに100以上のファイルに分かれていて、失敗しやすい）。
// CSS 変数 --font-noto-sans-jp / --font-lexend-giga は globals.css の :root で定義している。
import "@fontsource/noto-sans-jp/400.css";
import "@fontsource/noto-sans-jp/500.css";
import "@fontsource/noto-sans-jp/700.css";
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
import {
  COLOR_SCHEME_INIT_SCRIPT,
  PRINT_LIGHT_SCRIPT,
} from "@/lib/color-scheme/color-scheme";
import { env } from "@/lib/env";
import { FONT_SIZE_INIT_SCRIPT } from "@/lib/font-size/font-size";
import { feedPath } from "@/lib/routes";

const isDev = process.env.NODE_ENV === "development";
const ogImage = {
  url: "/ogp.jpg",
  width: 1200,
  height: 630,
  alt: `${siteConfig.siteName}のOGPイメージ`,
};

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
  // RSS リーダーがページから見つけられるように
  alternates: {
    types: {
      "application/rss+xml": [
        {
          url: feedPath(),
          title: `${siteConfig.siteName}（新しく要約を載せた議案）`,
        },
      ],
    },
  },
  openGraph: {
    title: siteConfig.siteName,
    description: siteConfig.siteDescription,
    images: [ogImage],
    siteName: siteConfig.siteName,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.siteName,
    description: siteConfig.siteDescription,
    images: [ogImage.url],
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
  /** globals.css の --primary と揃えること（FORK_GUIDELINES 4. カラーテーマの変更） */
  themeColor: "#1d5a94",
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
        {/* 同じく、覚えている明るさ（ダーク）を描く前に付ける */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_INIT_SCRIPT }}
        />
        {/* 印刷するときはライトにする（刷り終わったら戻す） */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: 中身はこのリポジトリの決まった文字列だけ
          dangerouslySetInnerHTML={{ __html: PRINT_LIGHT_SCRIPT }}
        />
      </head>
      <body className="font-sans antialiased bg-mirai-surface-light">
        {/* 色は globals.css の --mirai-loader（ダークで明るい青に変わる） */}
        <NextTopLoader showSpinner={false} color="var(--mirai-loader)" />
        {children}
      </body>
    </html>
  );
}
