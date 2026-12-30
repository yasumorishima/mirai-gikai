import { unstable_rethrow } from "next/navigation";
import { getActiveCouncilSession } from "@/features/council-sessions/server/loaders/get-active-council-session";
import { getBillsByCouncilSession } from "./get-bills-by-council-session";
import { getFeaturedBills } from "./get-featured-bills";
import { getThemeChips } from "./get-theme-chips";

/**
 * トップページ用のデータを並列取得する
 * BFF (Backend For Frontend) パターン
 *
 * テーマはトップではボタンだけを出し（ページを短く保つ）、
 * 押すとテーマの議案の一覧へ移る。議案は開会中の定例会のものを出す。
 */
export async function loadHomeData() {
  const [featuredBills, themeChips, activeSession] = await Promise.all([
    // 注目の議案は添えるだけの欄なので、読めなくてもページは出す
    // （失敗はキャッシュされないので、次の表示でまた読む）。
    // cookies を読むと Next が投げる知らせ（動的に描く印）は握りつぶさず投げ直す
    getFeaturedBills().catch((e) => {
      unstable_rethrow(e);
      console.error("Failed to load featured bills:", e);
      return [];
    }),
    getThemeChips(),
    getActiveCouncilSession(),
  ]);

  const activeSessionBills = activeSession
    ? await getBillsByCouncilSession(activeSession.id)
    : [];

  return {
    featuredBills,
    themeChips,
    activeSessionSlug: activeSession?.slug ?? null,
    activeSessionName: activeSession?.name ?? null,
    activeSessionBills,
  };
}
