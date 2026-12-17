import "server-only";
import { unstable_cache } from "next/cache";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  buildOrdinanceHistory,
  type OrdinanceBill,
  ordinanceNameOf,
  rawOrdinanceNameOf,
} from "../../shared/utils/ordinance-history";
import { toIlikePattern } from "../../shared/utils/search-query";
import { findBillsByNamePattern } from "../repositories/bill-repository";

/** 同じ条例の議案（その条例の名前が入る議案を読み、名前の形で絞る前のもの） */
const _getCachedBillsOfOrdinance = unstable_cache(
  async (ordinance: string, rawName: string): Promise<OrdinanceBill[]> => {
    // 全角・半角の違う書き方の議案も拾うため、2 つの形で探す
    const patterns = [...new Set([rawName, ordinance])].map(toIlikePattern);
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
export async function getOrdinanceHistory(bill: { id: string; name: string }) {
  const ordinance = ordinanceNameOf(bill.name);
  const rawName = rawOrdinanceNameOf(bill.name);
  if (!ordinance || !rawName) return null;
  const [bills, sessions] = await Promise.all([
    _getCachedBillsOfOrdinance(ordinance, rawName),
    getAllCouncilSessions(),
  ]);
  return buildOrdinanceHistory(bill, bills, sessions);
}
