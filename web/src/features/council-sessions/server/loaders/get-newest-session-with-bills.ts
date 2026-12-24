import "server-only";
import { getBillsByCouncilSession } from "@/features/bills/server/loaders/get-bills-by-council-session";
import type { CouncilSession } from "../../shared/types";
import { todayInJapan } from "../../shared/utils/session-period";
import { getAllCouncilSessions } from "./get-all-council-sessions";

/**
 * 議案を読める、いちばん新しい回（始まったばかりで要約がまだ無い回は飛ばす）。
 * 案内に使うだけなので、近い 3 回に無ければ null。
 */
export async function getNewestSessionWithBills(): Promise<{
  session: CouncilSession;
  slug: string;
  count: number;
} | null> {
  const today = todayInJapan();
  const started = (await getAllCouncilSessions())
    .filter((s) => s.start_date <= today)
    .sort((a, b) => b.start_date.localeCompare(a.start_date))
    .slice(0, 3);
  for (const session of started) {
    if (!session.slug) continue;
    const { length: count } = await getBillsByCouncilSession(session.id);
    if (count > 0) return { session, slug: session.slug, count };
  }
  return null;
}
