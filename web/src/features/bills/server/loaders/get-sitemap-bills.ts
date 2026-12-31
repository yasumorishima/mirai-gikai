import { unstable_cache } from "next/cache";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import { findPublishedBillsForSitemap } from "../repositories/bill-repository";

/** サイトマップに載せる議案（公開中のもの全部）。読めなかったときは投げる */
export const getSitemapBills = unstable_cache(
  async () => findPublishedBillsForSitemap(),
  ["sitemap-bills"],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.BILLS],
  }
);
