import "server-only";
import { unstable_cache } from "next/cache";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  buildOrdinanceHistory,
  type OrdinanceBill,
  ordinanceNamesOf,
  rawOrdinanceNamesOf,
} from "../../shared/utils/ordinance-history";
import { toIlikePattern } from "../../shared/utils/search-query";
import { findBillsByNamePattern } from "../repositories/bill-repository";

/** 条例の名前が入る議案（名前の形で絞る前のもの） */
const _getCachedBillsOfOrdinance = unstable_cache(
  async (names: string[]): Promise<OrdinanceBill[]> => {
    const patterns = names.map(toIlikePattern);
    const rows = (
      await Promise.all(patterns.map((p) => findBillsByNamePattern(p)))
    ).flat();
    const byId = new Map(rows.map((r) => [r.id, r]));
    return [...byId.values()].map((r) => ({
      id: r.id,
      name: r.name,
      bill_number: r.bill_number,
      status: r.status,
      status_note: r.status_note,
      council_session_id: r.council_session_id,
      published: r.publish_status === "published",
    }));
  },
  ["bills-of-ordinance"],
  { revalidate: 600, tags: [CACHE_TAGS.BILLS] }
);

/** 議案ページの「同じ条例のほかの議案」（条例の議案でない・ほかに無いときは null） */
export async function getOrdinanceHistory(bill: {
  id: string;
  name: string;
  bill_number: string | null;
}) {
  const ordinances = ordinanceNamesOf(bill);
  if (ordinances.length === 0) return null;
  // 全角・半角の違う書き方の議案も拾うため、書かれたままの形とそろえた形の両方で探す
  const names = [
    ...new Set([...rawOrdinanceNamesOf(bill.name), ...ordinances]),
  ].sort();
  const [bills, sessions] = await Promise.all([
    _getCachedBillsOfOrdinance(names),
    getAllCouncilSessions(),
  ]);
  return buildOrdinanceHistory(bill, bills, sessions);
}
