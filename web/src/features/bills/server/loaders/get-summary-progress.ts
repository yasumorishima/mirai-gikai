import { unstable_cache } from "next/cache";
import { findAllCouncilSessions } from "@/features/council-sessions/server/repositories/council-session-repository";
import { CACHE_TAGS, CODE_VERSION, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import {
  computeSummaryProgress,
  type SummaryProgress,
} from "../../shared/utils/summary-progress";
import { findAllBillPublishStatuses } from "../repositories/bill-repository";

/**
 * 要約の進み具合（全議案の数・要約がある数・作成中の定例会）。
 * 読めなければ null（表示しない）。失敗はキャッシュしない（次の表示でまた読む）
 */
export async function getSummaryProgress(): Promise<SummaryProgress | null> {
  try {
    return await _getCachedSummaryProgress();
  } catch (e) {
    console.error("Failed to load summary progress:", e);
    return null;
  }
}

const _getCachedSummaryProgress = unstable_cache(
  async (): Promise<SummaryProgress> => {
    const [sessions, bills] = await Promise.all([
      findAllCouncilSessions(),
      findAllBillPublishStatuses(),
    ]);
    // 読めなかったときは throw（null をキャッシュすると表示が消えたまま残る）
    if (!bills) throw new Error("bills could not be read");
    if (sessions.length === 0) throw new Error("council sessions empty");
    return computeSummaryProgress(sessions, bills);
  },
  ["summary-progress", CODE_VERSION],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.COUNCIL_SESSIONS],
  }
);
