import "server-only";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  findFeaturedTags,
  findPublishedBillFacts,
} from "../repositories/bill-repository";

/** 公開議案ぜんぶの、名前・番号・結果・定例会・テーマ。読めなかったときは投げる（空をキャッシュに残さない） */
export const getBillFacts = unstable_cache(
  () => findPublishedBillFacts(),
  ["published-bill-facts-status"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS],
  }
);

/** テーマの一覧（並び順つき） */
export const getThemeTags = unstable_cache(
  () => findFeaturedTags(),
  ["featured-theme-tags"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS],
  }
);
