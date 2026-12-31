import "server-only";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS, CODE_VERSION, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import { routes } from "@/lib/routes";
import type { RssFeedItem } from "@/lib/seo/rss-feed";
import { findLatestPublishedBillsForFeed } from "../repositories/bill-repository";

/** RSS に載せる件数 */
const FEED_SIZE = 50;

/**
 * RSS に載せる議案（要約を載せた議案のうち、出された日の新しいもの）。
 * 要約を載せた日は持っていないので、出された日で選ぶ。古い回の要約をあとから足しても、新着には出ない。
 * 出された日の分からない議案は載せない。
 */
export const getFeedBills = unstable_cache(
  async (): Promise<RssFeedItem[]> => {
    const rows = await findLatestPublishedBillsForFeed(FEED_SIZE);
    return rows.map((row) => {
      const content = Array.isArray(row.bill_contents)
        ? row.bill_contents[0]
        : row.bill_contents;
      return {
        path: routes.billDetail(row.id),
        title: content?.title || row.name,
        description: content?.summary || row.name,
        date: row.published_at,
      };
    });
  },
  ["feed-bills", CODE_VERSION],
  { revalidate: DATA_CACHE_SECONDS, tags: [CACHE_TAGS.BILLS] }
);
