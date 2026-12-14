import { unstable_cache } from "next/cache";
import { findAllCouncilSessions } from "@/features/council-sessions/server/repositories/council-session-repository";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  computeSummaryProgress,
  type SummaryProgress,
} from "../../shared/utils/summary-progress";
import { findAllBillPublishStatuses } from "../repositories/bill-repository";

/**
 * 要約の進み具合（全議案の数・要約がある数・作成中の定例会）。読めなければ null（表示しない）
 */
export async function getSummaryProgress(): Promise<SummaryProgress | null> {
  return _getCachedSummaryProgress();
}

const _getCachedSummaryProgress = unstable_cache(
  async (): Promise<SummaryProgress | null> => {
    const [sessions, bills] = await Promise.all([
      findAllCouncilSessions(),
      findAllBillPublishStatuses(),
    ]);
    if (!bills || sessions.length === 0) return null;
    return computeSummaryProgress(sessions, bills);
  },
  ["summary-progress"],
  {
    revalidate: 600,
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.COUNCIL_SESSIONS],
  }
);
