import "server-only";
import { cache } from "react";
import { getBillFacts } from "@/features/bills/server/loaders/get-bill-facts";
import { kindOfBill } from "@/features/bills/shared/utils/search-kinds";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getResultLabels } from "@/features/council-sessions/server/loaders/get-session-results";
import { NOT_DECIDED } from "@/features/years/shared/utils/year-view";
import type { Petition } from "../../shared/utils/petition-view";

/** 載せている請願のすべて */
export const getPetitions = cache(async (): Promise<Petition[]> => {
  const [bills, sessions] = await Promise.all([
    getBillFacts(),
    getAllCouncilSessions(),
  ]);
  const sessionOf = new Map(sessions.map((s) => [s.id, s]));
  const labels = getResultLabels();
  return bills.flatMap((bill) => {
    const session = sessionOf.get(bill.council_session_id ?? "");
    if (!session || kindOfBill(bill) !== "petition") return [];
    return [
      {
        id: bill.id,
        bill_number: bill.bill_number,
        sessionName: session.name,
        startDate: session.start_date,
        tags: bill.tags,
        result: labels.get(bill.id) ?? NOT_DECIDED,
      },
    ];
  });
});
