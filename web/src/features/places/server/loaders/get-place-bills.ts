import "server-only";
import { unstable_rethrow } from "next/navigation";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import type { BillHeadline } from "@/features/bills/server/repositories/bill-repository";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { retrySoon } from "@/lib/refresh-at-midnight";

export type PlaceBill = BillHeadline & {
  /** 出された定例会の名前（分からなければ空） */
  sessionName: string;
};

/**
 * 立体で見られる場所の議案の題名と、出された定例会。
 * 読めなくてもページは出す（題名の無いカードになるだけ）
 */
export async function getPlaceBills(
  ids: readonly string[]
): Promise<ReadonlyMap<string, PlaceBill>> {
  try {
    const [headlines, sessions] = await Promise.all([
      getBillHeadlines(ids),
      getAllCouncilSessions().catch(async (e) => {
        unstable_rethrow(e);
        console.error("定例会の一覧を読めませんでした", e);
        await retrySoon();
        return [];
      }),
    ]);
    const names = new Map(sessions.map((s) => [s.id, s.name]));
    return new Map(
      [...headlines].map(([id, bill]) => [
        id,
        {
          ...bill,
          sessionName: names.get(bill.council_session_id ?? "") ?? "",
        },
      ])
    );
  } catch (e) {
    unstable_rethrow(e);
    console.error("場所の議案の題名を読めませんでした", e);
    await retrySoon();
    return new Map();
  }
}
