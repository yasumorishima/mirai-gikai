import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { countAllBillsByCouncilSession } from "../repositories/bill-repository";

/**
 * 定例会の議案の数（要約前の議案も数える）。読めなければ null。
 * 要約は新しい定例会から順に足しているので、公開している数より多いことがある。
 */
export async function getCouncilSessionBillCount(
  councilSessionId: string
): Promise<number | null> {
  return _getCachedCount(councilSessionId);
}

const _getCachedCount = unstable_cache(
  async (councilSessionId: string) =>
    countAllBillsByCouncilSession(councilSessionId),
  ["council-session-bill-count"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS],
  }
);
