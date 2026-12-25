import "server-only";
import {
  getBillFacts,
  getThemeTags,
} from "@/features/bills/server/loaders/get-bill-facts";
import {
  buildSessionOverview,
  type SessionOverviewYear,
} from "../../shared/utils/session-overview";
import { getAllCouncilSessions } from "./get-all-council-sessions";

/** 年ごとの、各回の議案の数と多かったテーマ（新しい年が先） */
export async function getSessionOverview(): Promise<SessionOverviewYear[]> {
  const [sessions, bills, tags] = await Promise.all([
    getAllCouncilSessions(),
    getBillFacts(),
    getThemeTags(),
  ]);
  return buildSessionOverview(sessions, bills, tags);
}
