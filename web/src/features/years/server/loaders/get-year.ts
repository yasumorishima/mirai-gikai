import "server-only";
import { cache } from "react";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import {
  getBillFacts,
  getThemeTags,
} from "@/features/bills/server/loaders/get-bill-facts";
import { isSplitVote } from "@/features/bills/server/loaders/get-bill-votes";
import { findPublishedBillsByIds } from "@/features/bills/server/repositories/bill-repository";
import { getResultLabel } from "@/features/bills/shared/utils/bill-result-label";
import { billYearsOf, eraYear } from "@/features/bills/shared/utils/ward-years";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getSessionResult } from "@/features/council-sessions/server/loaders/get-session-results";
import { buildSessionOverview } from "@/features/council-sessions/shared/utils/session-overview";
import { countThemes } from "@/features/council-sessions/shared/utils/theme-counts";
import { getBudgets } from "@/features/money/server/loaders/get-budgets";
import { getContracts } from "@/features/works/server/loaders/get-works";
import { workTitle } from "@/features/works/shared/utils/works-view";
import {
  describePetitionResults,
  groupYearBills,
  NOT_DECIDED,
  petitionsOf,
  type YearGroupKey,
} from "../../shared/utils/year-view";

export type YearItem = {
  id: string;
  title: string;
  /** 可決でないときの結果（否決・撤回など） */
  note: string | null;
};

const getYearSources = cache(async () => {
  const [bills, sessions] = await Promise.all([
    getBillFacts(),
    getAllCouncilSessions(),
  ]);
  return { bills, sessions, yearOf: billYearsOf(bills, sessions) };
});

/** 議案のある年（西暦・新しい年が先） */
export const getYears = cache(async (): Promise<number[]> => {
  const { yearOf } = await getYearSources();
  return [...new Set(Object.values(yearOf))].sort((a, b) => b - a);
});

/** その年に出された議案のまとめ */
export async function getYear(year: number) {
  const { bills: all, sessions, yearOf } = await getYearSources();
  const bills = all.filter((b) => yearOf[b.id] === year);
  const ids = new Set(bills.map((b) => b.id));
  const own = sessions
    .filter((s) => Number(s.start_date.slice(0, 4)) === year)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  const groups = groupYearBills(
    bills,
    own.map((s) => s.id)
  );
  const [tags, rows] = await Promise.all([
    getThemeTags(),
    findPublishedBillsByIds(
      Object.values(groups).flat(),
      await getDifficultyLevel()
    ),
  ]);
  const rowOf = new Map(rows.map((row) => [row.id, row]));
  const itemsOf = (key: YearGroupKey): YearItem[] =>
    groups[key].flatMap((id) => {
      const row = rowOf.get(id);
      if (!row) return [];
      return [
        {
          id,
          title:
            (Array.isArray(row.bill_contents) && row.bill_contents[0]?.title) ||
            row.name,
          note:
            row.status === "approved"
              ? null
              : row.status === "rejected"
                ? (getResultLabel(row) ?? "否決")
                : NOT_DECIDED,
        },
      ];
    });

  const petitions = petitionsOf(bills);
  const contracts = getContracts().filter((c) => ids.has(c.billId));
  const results = own.flatMap((s) => getSessionResult(s.slug) ?? []);
  return {
    year,
    proposals: bills.length - petitions.length,
    petitions: petitions.length,
    petitionResults: describePetitionResults(
      petitions.map((b) => b.id),
      results.flatMap((r) => r.results)
    ),
    /** 市会に出されたうち、要約がまだで載せていない数 */
    waiting: Math.max(
      results.reduce((sum, r) => sum + r.total, 0) - bills.length,
      0
    ),
    split: bills.filter((b) => isSplitVote(b.id)).length,
    sessions:
      buildSessionOverview(own, bills, tags).find(
        (y) => y.year === eraYear(year)
      )?.sessions ?? [],
    themes: countThemes(bills, tags)
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count),
    rules: [
      { label: "新しくつくる", items: itemsOf("newRule") },
      { label: "全部を作り直す", items: itemsOf("remadeRule") },
      { label: "なくす", items: itemsOf("endedRule") },
    ],
    statements: [
      { label: "国などへの意見書", items: itemsOf("opinion") },
      { label: "決議", items: itemsOf("resolution") },
    ],
    works: contracts
      .map((c) => ({
        id: c.billId,
        title: workTitle(c.title),
        yen: c.yen,
        longTerm: c.longTerm,
      }))
      .sort((a, b) => b.yen - a.yen),
    budget: getBudgets().find((b) => b.fiscalYear === year)?.total ?? null,
  };
}

export type YearSummary = Awaited<ReturnType<typeof getYear>>;
