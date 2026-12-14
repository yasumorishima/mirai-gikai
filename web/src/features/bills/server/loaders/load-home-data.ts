import { getBillsByFeaturedTags } from "@/features/bills/server/loaders/get-bills-by-featured-tags";
import { getActiveCouncilSession } from "@/features/council-sessions/server/loaders/get-active-council-session";
import { getBillsByCouncilSession } from "./get-bills-by-council-session";
import { getFeaturedBills } from "./get-featured-bills";
import { getPreviousSessionBills } from "./get-previous-session-bills";

/**
 * トップページ用のデータを並列取得する
 * BFF (Backend For Frontend) パターン
 */
export async function loadHomeData() {
  const [featuredBills, billsByTag, previousSessionData, activeSession] =
    await Promise.all([
      getFeaturedBills(),
      getBillsByFeaturedTags(),
      getPreviousSessionBills(),
      getActiveCouncilSession(),
    ]);

  // タグがまだ無い（議案に付けていない）ときは、開会中の定例会の議案を代わりに出す
  const activeSessionBills =
    billsByTag.length === 0 && activeSession
      ? await getBillsByCouncilSession(activeSession.id)
      : [];

  return {
    billsByTag,
    featuredBills,
    previousSessionData,
    activeSessionSlug: activeSession?.slug ?? null,
    activeSessionName: activeSession?.name ?? null,
    activeSessionBills,
  };
}
