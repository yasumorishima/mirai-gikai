import "server-only";
import { cache } from "react";
import { getBillFacts } from "@/features/bills/server/loaders/get-bill-facts";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { buildOrdinances } from "../../shared/utils/ordinance-view";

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
    })
  );
});
