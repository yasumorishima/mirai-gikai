import { unstable_cache } from "next/cache";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import type { CouncilSession } from "../../shared/types";
import { findCurrentCouncilSession } from "../repositories/council-session-repository";

/**
 * 指定日（日本時間の YYYY-MM-DD）に開催中の定例会を取得
 * 指定日が開始日と終了日の範囲内にある会期を返す
 */
export async function getCurrentCouncilSession(
  today: string
): Promise<CouncilSession | null> {
  return _getCachedCurrentCouncilSession(today);
}

const _getCachedCurrentCouncilSession = unstable_cache(
  async (targetDate: string): Promise<CouncilSession | null> => {
    return findCurrentCouncilSession(targetDate);
  },
  ["current-council-session"],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.COUNCIL_SESSIONS],
  }
);
