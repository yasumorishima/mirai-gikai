import type { MetadataRoute } from "next";

/**
 * robots.txt の中身。検索に載せない場所（下書きの確認用・API・部品の見本）を除き、
 * サイトマップの場所を知らせる。
 */
export function buildRobots(baseUrl: string): MetadataRoute.Robots {
  const base = baseUrl.replace(/\/+$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/preview/", "/api/", "/dev/"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
