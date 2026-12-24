import "server-only";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import {
  buildRecentChanges,
  buildUpcomingChanges,
  changeBillIds,
  type UpcomingChangeMonth,
} from "../../shared/utils/upcoming-changes";
import {
  findPublishedBillsByIds,
  findTagsByBillIds,
} from "../repositories/bill-repository";
import { getAllBillStarts } from "./get-bill-starts";

/**
 * 「これから変わること」と「この1年に変わったこと」の一覧（始まる日がある公開議案）。
 * 今日の日付で絞るので、キャッシュはしない（数十件の議案を id で読むだけ）。
 */
export async function getChanges(): Promise<{
  upcoming: UpcomingChangeMonth[];
  recent: UpcomingChangeMonth[];
}> {
  const starts = getAllBillStarts();
  const today = todayInJapan();
  const ids = changeBillIds(starts, today);
  if (ids.length === 0) return { upcoming: [], recent: [] };

  const difficultyLevel = await getDifficultyLevel();
  const [rows, tags] = await Promise.all([
    findPublishedBillsByIds(ids, difficultyLevel),
    findTagsByBillIds(ids),
  ]);
  const bills = rows.map((row) => ({
    id: row.id,
    status: row.status,
    title:
      (Array.isArray(row.bill_contents) && row.bill_contents[0]?.title) ||
      row.name,
    themes: (tags.get(row.id) ?? []).map((tag) => tag.label),
  }));
  return {
    upcoming: buildUpcomingChanges(starts, bills, today),
    recent: buildRecentChanges(starts, bills, today),
  };
}
