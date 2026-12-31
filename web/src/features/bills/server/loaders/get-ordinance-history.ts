import "server-only";
import { unstable_cache } from "next/cache";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import {
  buildOrdinanceHistory,
  namedOrdinances,
  type OrdinanceBill,
} from "../../shared/utils/ordinance-history";
import { toIlikePattern } from "../../shared/utils/search-query";
import {
  findBillNamesByIds,
  findBillsByNamePattern,
} from "../repositories/bill-repository";
import { ordinanceSource } from "./get-ordinance-changes";

/** 条例の名前が入る議案と、まとめて変えた議案（名前の形で絞る前のもの） */
const _getCachedBillsOfOrdinance = unstable_cache(
  async (names: string[], ids: string[]): Promise<OrdinanceBill[]> => {
    const patterns = names.map(toIlikePattern);
    const rows = (
      await Promise.all([
        ...patterns.map((p) => findBillsByNamePattern(p)),
        findBillNamesByIds(ids),
      ])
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
  ["bills-of-ordinance-changes"],
  { revalidate: DATA_CACHE_SECONDS, tags: [CACHE_TAGS.BILLS] }
);

/** 議案ページの「同じ条例のほかの議案」（条例の議案でない・ほかに無いときは null） */
export async function getOrdinanceHistory(bill: {
  id: string;
  name: string;
  bill_number: string | null;
}) {
  const ordinances = namedOrdinances(bill, ordinanceSource);
  if (ordinances.length === 0) return null;
  // 名前は NFKC でそろえてあり、DB 側も NFKC の写し（name_search）を探すので、
  // 全角・半角が混ざった書き方の議案も 1 つの形で拾える
  const names = ordinances
    .flatMap((name) => [name, ...ordinanceSource.formerNames(name)])
    .sort();
  const [bills, sessions] = await Promise.all([
    // id も渡す（キャッシュの鍵に入り、データが新しくなったら読み直す）
    _getCachedBillsOfOrdinance(names, ordinanceSource.billIdsChanging(names)),
    getAllCouncilSessions(),
  ]);
  return buildOrdinanceHistory(bill, bills, sessions, ordinanceSource);
}
