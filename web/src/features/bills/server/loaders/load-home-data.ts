import { getActiveCouncilSession } from "@/features/council-sessions/server/loaders/get-active-council-session";
import { getBillsByCouncilSession } from "./get-bills-by-council-session";
import { getFeaturedBills } from "./get-featured-bills";
import { getPreviousSessionBills } from "./get-previous-session-bills";
import { getThemeChips } from "./get-theme-chips";

/**
 * トップページ用のデータを並列取得する
 * BFF (Backend For Frontend) パターン
 *
 * テーマはトップではボタンだけを出し（ページを短く保つ）、
 * 押すとテーマの議案の一覧へ移る。議案は開会中の定例会のものを出す。
 */
export async function loadHomeData() {
  const [featuredBills, themeChips, previousSessionData, activeSession] =
    await Promise.all([
      getFeaturedBills(),
      getThemeChips(),
      getPreviousSessionBills(),
      getActiveCouncilSession(),
    ]);

  const activeSessionBills = activeSession
    ? await getBillsByCouncilSession(activeSession.id)
    : [];

  return {
    featuredBills,
    themeChips,
    previousSessionData,
    activeSessionSlug: activeSession?.slug ?? null,
    activeSessionName: activeSession?.name ?? null,
    activeSessionBills,
  };
}
