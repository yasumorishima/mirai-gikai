import type { CouncilSession } from "../types";
import {
  groupSessionsByYear,
  type SessionLink,
} from "./group-sessions-by-year";
import { countThemes, mostThemeNote } from "./theme-counts";

export type SessionOverviewItem = SessionLink & {
  count: number;
  startDate: string;
  endDate: string | null;
  /** いちばん多いテーマ（「子育て・教育」の19件）。はっきりしなければ null */
  most: string | null;
};

export type SessionOverviewYear = {
  /** 例：令和8年 */
  year: string;
  total: number;
  sessions: SessionOverviewItem[];
};

type SessionBill = {
  council_session_id: string | null;
  tags: readonly { id: string }[];
};

/** 議案の載っている回だけを、年ごとにまとめる（新しい年が先、年の中は回の順） */
export function buildSessionOverview(
  sessions: CouncilSession[],
  bills: readonly SessionBill[],
  tags: readonly { id: string; label: string }[]
): SessionOverviewYear[] {
  const billsOf = new Map<string | null, SessionBill[]>();
  for (const bill of bills) {
    const own = billsOf.get(bill.council_session_id);
    if (own) own.push(bill);
    else billsOf.set(bill.council_session_id, [bill]);
  }
  const bySlug = new Map(sessions.map((s) => [s.slug, s]));
  return groupSessionsByYear(sessions).flatMap((group) => {
    const items = group.sessions.flatMap((link) => {
      const session = bySlug.get(link.slug);
      const own = session ? billsOf.get(session.id) : undefined;
      if (!session || !own) return [];
      return {
        ...link,
        count: own.length,
        startDate: session.start_date,
        endDate: session.end_date,
        most: mostThemeNote(countThemes(own, tags)),
      };
    });
    if (items.length === 0) return [];
    const total = items.reduce((sum, item) => sum + item.count, 0);
    return { year: group.year, total, sessions: items };
  });
}
