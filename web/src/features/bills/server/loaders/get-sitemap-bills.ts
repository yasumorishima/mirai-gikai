import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { findPublishedBillsForSitemap } from "../repositories/bill-repository";

/** サイトマップに載せる議案（公開中のもの全部）。読めなかったときは投げる */
export const getSitemapBills = unstable_cache(
  async () => findPublishedBillsForSitemap(),
  ["sitemap-bills"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS],
  }
);
