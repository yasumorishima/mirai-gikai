import "server-only";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import {
  buildUpcomingChanges,
  type UpcomingChangeMonth,
  upcomingBillIds,
} from "../../shared/utils/upcoming-changes";
import {
  findPublishedBillsByIds,
  findTagsByBillIds,
} from "../repositories/bill-repository";
import { getAllBillStarts } from "./get-bill-starts";

/**
 * 「これから変わること」の一覧（今日から後に始まる日がある公開議案）。
 * 今日の日付で絞るので、キャッシュはしない（数十件の議案を id で読むだけ）。
 */
export async function getUpcomingChanges(): Promise<UpcomingChangeMonth[]> {
  const starts = getAllBillStarts();
  const today = todayInJapan();
  const ids = upcomingBillIds(starts, today);
  if (ids.length === 0) return [];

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
  return buildUpcomingChanges(starts, bills, today);
}
