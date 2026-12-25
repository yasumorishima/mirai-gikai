import "server-only";
import { unstable_cache } from "next/cache";
import {
  findFeaturedTags,
  findPublishedBillSessionTags,
} from "@/features/bills/server/repositories/bill-repository";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  buildSessionOverview,
  type SessionOverviewYear,
} from "../../shared/utils/session-overview";
import { getAllCouncilSessions } from "./get-all-council-sessions";

/** 議案の数（回ごと・テーマごと）。読めなかったときは投げる（空をキャッシュに残さない） */
const getSessionBillTags = unstable_cache(
  () => Promise.all([findPublishedBillSessionTags(), findFeaturedTags()]),
  ["session-bill-tags"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS],
  }
);

/** 年ごとの、各回の議案の数と多かったテーマ（新しい年が先） */
export async function getSessionOverview(): Promise<SessionOverviewYear[]> {
  const [sessions, [bills, tags]] = await Promise.all([
    getAllCouncilSessions(),
    getSessionBillTags(),
  ]);
  return buildSessionOverview(sessions, bills, tags);
}
