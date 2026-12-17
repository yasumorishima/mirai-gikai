import { siteConfig } from "@/config/site.config";
import { getFeedBills } from "@/features/bills/server/loaders/get-feed-bills";
import { env } from "@/lib/env";
import { feedPath } from "@/lib/routes";
import { buildRssFeed } from "@/lib/seo/rss-feed";

// 読むたびに作る（中身は getFeedBills が 10 分ためる。ビルドのときはデータベースを読まない）
export const dynamic = "force-dynamic";

export async function GET() {
  const xml = buildRssFeed({
    baseUrl: env.webUrl,
    title: siteConfig.siteName,
    description: `${siteConfig.siteName}で新しく要約を載せた議案（議案が出された日の新しい順）`,
    feedPath: feedPath(),
    items: await getFeedBills(),
    now: new Date(),
  });
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      // RSS リーダーが何度読みに来ても、10 分は CDN にためたものを返す
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=600",
    },
  });
}
