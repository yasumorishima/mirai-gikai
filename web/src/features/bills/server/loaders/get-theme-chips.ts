import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { type ThemeChip, toThemeChips } from "../../shared/utils/theme-chips";
import {
  findFeaturedTags,
  findPublishedBillTagLinks,
} from "../repositories/bill-repository";

/**
 * テーマのボタン（並び順のとおり・公開議案の数つき）。
 * 読めなかったときは投げる（空をキャッシュに残さない）。
 */
export const getThemeChips = unstable_cache(
  async (): Promise<ThemeChip[]> => {
    const [tags, links] = await Promise.all([
      findFeaturedTags(),
      findPublishedBillTagLinks(),
    ]);
    return toThemeChips(tags, links);
  },
  ["theme-chips"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS],
  }
);
