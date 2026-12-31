import { unstable_cache } from "next/cache";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import { countAllBillsByCouncilSession } from "../repositories/bill-repository";

/**
 * 定例会の議案の数（要約前の議案も数える）。読めなければ null（数を出さない）。
 * 要約は新しい定例会から順に足しているので、公開している数より多いことがある。
 * 失敗はキャッシュしない（次の表示でまた読む）
 */
export async function getCouncilSessionBillCount(
  councilSessionId: string
): Promise<number | null> {
  try {
    return await _getCachedCount(councilSessionId);
  } catch (e) {
    console.error("Failed to load council session bill count:", e);
    return null;
  }
}

const _getCachedCount = unstable_cache(
  async (councilSessionId: string) =>
    countAllBillsByCouncilSession(councilSessionId),
  ["council-session-bill-count"],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.BILLS],
  }
);
