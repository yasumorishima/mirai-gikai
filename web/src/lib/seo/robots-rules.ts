import type { MetadataRoute } from "next";
import { NO_CRAWL_PATTERNS } from "./crawl-rules";

/**
 * AI の学習や回答のためにページを集める仕組みと、営業向けに集める仕組み。
 *
 * facebookexternalhit は入れない。リンクを送ったときに題と絵を出すためのもので
 * （LINE も同じ名前を使う）、断つと共有したときの見た目が消える。
 */
export const AI_CRAWLERS = [
  "Meta-ExternalAgent",
  "FacebookBot",
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "Google-Extended",
  "CCBot",
  "Bytespider",
  "PerplexityBot",
  "Amazonbot",
  "Applebot-Extended",
  "cohere-ai",
  "YouBot",
  "Diffbot",
  "omgili",
  "ImagesiftBot",
  "DataForSeoBot",
  "AwarioRssBot",
  "AwarioSmartBot",
  "MJ12bot",
];

/**
 * robots.txt の中身。おもな AI のクローラー（AI_CRAWLERS）は、どのページも断る。
 * ほかには、検索に載せない場所
 * （下書きの確認用・API・部品の見本）と、条件の組み合わせを除き、
 * サイトマップの場所を知らせる。
 */
export function buildRobots(baseUrl: string): MetadataRoute.Robots {
  const base = baseUrl.replace(/\/+$/, "");
  return {
    rules: [
      { userAgent: AI_CRAWLERS, disallow: "/" },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/preview/", "/api/", "/dev/", ...NO_CRAWL_PATTERNS],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
