import "server-only";
import { cache } from "react";
import { getBillFacts } from "@/features/bills/server/loaders/get-bill-facts";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import { ordinanceSource } from "@/features/bills/server/loaders/get-ordinance-changes";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import {
  buildOrdinances,
  type Ordinance,
  searchOrdinances,
} from "../../shared/utils/ordinance-view";

/** 令和元年の第2回定例会から、市会で議案になった条例（新しく議案になったものが先） */
export const getOrdinances = cache(async () => {
  const [bills, sessions] = await Promise.all([
    getBillFacts(),
    getAllCouncilSessions(),
  ]);
  const sessionOf = new Map(sessions.map((s) => [s.id, s]));
  return buildOrdinances(
    bills.flatMap((bill) => {
      const session = sessionOf.get(bill.council_session_id ?? "");
      return session
        ? [
            {
              ...bill,
              sessionName: session.name,
              startDate: session.start_date,
            },
          ]
        : [];
    }),
    ordinanceSource
  );
});

/** 言葉（normalizeSearchQuery でそろえたもの）で探した条例 */
export async function findOrdinances(query: string): Promise<Ordinance[]> {
  const all = await getOrdinances();
  const titles = await getBillHeadlines([
    ...new Set(all.flatMap((o) => o.bills.map((b) => b.id))),
  ]);
  return searchOrdinances(all, query, (id) => titles.get(id)?.title);
}
