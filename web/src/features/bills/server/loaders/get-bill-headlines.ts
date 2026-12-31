import "server-only";
import { unstable_cache } from "next/cache";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import {
  type BillHeadline,
  findPublishedBillHeadlines,
} from "../repositories/bill-repository";

const _getCachedHeadlines = unstable_cache(
  findPublishedBillHeadlines,
  ["published-bill-headlines-with-session"],
  { revalidate: DATA_CACHE_SECONDS, tags: [CACHE_TAGS.BILLS] }
);

/** id で選んだ公開議案の、題名と結果（いま選ばれている説明の題名）。読めなかったときは投げる */
export async function getBillHeadlines(
  ids: readonly string[]
): Promise<ReadonlyMap<string, BillHeadline>> {
  if (ids.length === 0) return new Map();
  const rows = await _getCachedHeadlines(
    [...ids].sort(),
    await getDifficultyLevel()
  );
  return new Map(rows.map((row) => [row.id, row]));
}
