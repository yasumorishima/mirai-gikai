import path from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// proxy.ts は、いまは一部のページでしか動かない。Basic 認証を設定しても掛からないので、
// 掛かっているつもりで公開しないように、ここで止める
if (process.env.BASIC_AUTH_USER && process.env.BASIC_AUTH_PASSWORD) {
  throw new Error(
    "Basic 認証を使うときは、web/src/proxy.ts の matcher を全部のページに広げてから、この確認を外してください"
  );
}

const nextConfig: NextConfig = {
  // ビルドのときに埋め込む（src/lib/cache-tags.ts の CODE_VERSION）
  env: {
    CODE_VERSION: process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now()),
  },
  // アドレスを途中まで打った・後ろを消した人を、いちばん近いページへ送る
  async redirects() {
    return [
      { source: "/bills", destination: "/search", permanent: false },
      { source: "/session", destination: "/sessions", permanent: false },
      {
        source: "/sessions/:slug",
        destination: "/sessions/:slug/bills",
        permanent: false,
      },
    ];
  },
  // 画面を守るための応答ヘッダー
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // ほかのサイトの枠（iframe）の中に表示させない
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // ファイルの種類をブラウザに推測させない
          { key: "X-Content-Type-Options", value: "nosniff" },
          // ほかのサイトへ移るときは、どのページから来たかを渡さずサイト名だけ渡す
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // カメラ・マイク・位置情報は使わない
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  experimental: {
    serverSourceMaps: true,
  },
  typedRoutes: true,
  turbopack: {
    // Next 16 は絶対パスを求める（モノレポの根）
    root: path.join(__dirname, ".."),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      ...(isDev
        ? [
            {
              protocol: "https" as const,
              hostname: "placehold.co",
            },
          ]
        : []),
    ],
    ...(isDev && {
      dangerouslyAllowSVG: true,
      contentDispositionType: "attachment" as const,
      contentSecurityPolicy:
        "default-src 'self'; script-src 'none'; sandbox;",
    }),
  },
};

export default nextConfig;
