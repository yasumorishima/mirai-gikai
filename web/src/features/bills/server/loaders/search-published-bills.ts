import { unstable_cache } from "next/cache";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { BillWithContent } from "../../shared/types";
import { billIdsInWard } from "../../shared/utils/bill-wards";
import {
  rankSearchCandidates,
  splitSearchTerms,
  toIlikePattern,
} from "../../shared/utils/search-query";
import {
  findBillIdsWithPublicInterview,
  findPublishedBillCandidatesByIds,
  findPublishedBillCandidatesByTag,
  findPublishedBillCandidatesByTerm,
  findPublishedBillsByIds,
  findTagsByBillIds,
} from "../repositories/bill-repository";
import { withOppositionNotes } from "./get-bill-votes";
import { getAllBillWards } from "./get-bill-wards";

/** 一度に出す件数。多いときは言葉を足して絞ってもらう。 */
export const SEARCH_RESULTS_LIMIT = 50;

export type BillSearchResult = {
  bills: BillWithContent[];
  /** 当たった議案の数（出すのは新しい順に SEARCH_RESULTS_LIMIT 件まで） */
  total: number;
};

/**
 * 言葉で公開議案を探す（議案名・題・要約の部分一致）。
 *
 * 本家は議案が数十件なので全件を手元で絞るが、横浜は 2,000 件を超えるため
 * データベースで絞る。語が複数あるときは、どの語も含む議案だけを出す。
 *
 * @param query normalizeSearchQuery を通した文字列
 */
/** 反対した会派の一行はキャッシュの外で付ける（賛否の JSON を merge したらすぐ出るように） */
function withNotes(result: BillSearchResult): BillSearchResult {
  return { ...result, bills: withOppositionNotes(result.bills) };
}

export async function searchPublishedBills(
  query: string
): Promise<BillSearchResult> {
  const difficultyLevel = await getDifficultyLevel();
  return withNotes(await _getCachedSearch(query, difficultyLevel));
}

const _getCachedSearch = unstable_cache(
  async (
    query: string,
    difficultyLevel: DifficultyLevelEnum
  ): Promise<BillSearchResult> => {
    const terms = splitSearchTerms(query);
    if (terms.length === 0) return { bills: [], total: 0 };

    const perTerm = await Promise.all(
      terms.map((term) =>
        findPublishedBillCandidatesByTerm(toIlikePattern(term), difficultyLevel)
      )
    );
    let candidates = perTerm[0];
    for (const next of perTerm.slice(1)) {
      const ids = new Set(next.map((c) => c.id));
      candidates = candidates.filter((c) => ids.has(c.id));
    }
    return toSearchResult(candidates, difficultyLevel);
  },
  // 名前を変えると、検索の写しの列に切り替える前のためた結果を使わない
  ["search-published-bills-nfkc"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);

/**
 * テーマが付いた公開議案（言葉で探すときと同じく、新しい定例会から）。
 *
 * @param tagId 形を確かめた（UUID の）テーマの id
 */
export async function listPublishedBillsByTag(
  tagId: string
): Promise<BillSearchResult> {
  const difficultyLevel = await getDifficultyLevel();
  return withNotes(await _getCachedTagList(tagId, difficultyLevel));
}

const _getCachedTagList = unstable_cache(
  async (
    tagId: string,
    difficultyLevel: DifficultyLevelEnum
  ): Promise<BillSearchResult> => {
    const candidates = await findPublishedBillCandidatesByTag(
      tagId,
      difficultyLevel
    );
    return toSearchResult(candidates, difficultyLevel);
  },
  ["published-bills-by-tag"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);

/**
 * 場所がその区にある公開議案（要約の wards: から・新しい定例会から）。
 *
 * @param ward 区の一覧にあることを確かめた名前
 */
export async function listPublishedBillsByWard(
  ward: string
): Promise<BillSearchResult> {
  const ids = billIdsInWard(getAllBillWards(), ward);
  if (ids.length === 0) return { bills: [], total: 0 };
  const difficultyLevel = await getDifficultyLevel();
  // id の並びもキャッシュの鍵に入れる（区の JSON を merge したら、古い結果を使わない）
  return withNotes(await _getCachedWardList(ids, difficultyLevel));
}

const _getCachedWardList = unstable_cache(
  async (
    ids: string[],
    difficultyLevel: DifficultyLevelEnum
  ): Promise<BillSearchResult> => {
    const candidates = await findPublishedBillCandidatesByIds(
      ids,
      difficultyLevel
    );
    return toSearchResult(candidates, difficultyLevel);
  },
  ["published-bills-by-ward"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);

/**
 * 当たった議案を新しい定例会から並べ、先頭の SEARCH_RESULTS_LIMIT 件に説明とテーマを付ける。
 */
async function toSearchResult(
  candidates: Parameters<typeof rankSearchCandidates>[0],
  difficultyLevel: DifficultyLevelEnum
): Promise<BillSearchResult> {
  if (candidates.length === 0) return { bills: [], total: 0 };

  const sessions = await getAllCouncilSessions();
  const startById = new Map(sessions.map((s) => [s.id, s.start_date]));
  const top = rankSearchCandidates(candidates, startById, SEARCH_RESULTS_LIMIT);

  const ids = top.map((c) => c.id);
  const [rows, tagsByBillId, interviewBillIds] = await Promise.all([
    findPublishedBillsByIds(ids, difficultyLevel),
    findTagsByBillIds(ids),
    findBillIdsWithPublicInterview(ids),
  ]);

  const byId = new Map<string, BillWithContent>();
  for (const item of rows) {
    const { bill_contents, ...bill } = item;
    byId.set(item.id, {
      ...bill,
      // 本文は取っていない（結果のカードは題と状態だけを出す）
      bill_content:
        Array.isArray(bill_contents) && bill_contents[0]
          ? { ...bill_contents[0], content: "" }
          : undefined,
      tags: tagsByBillId.get(item.id) ?? [],
      hasPublicInterview: interviewBillIds.has(item.id),
    });
  }

  // 並びは rankSearchCandidates の順（新しい定例会から）
  const bills = ids
    .map((id) => byId.get(id))
    .filter((b): b is BillWithContent => b !== undefined);

  return { bills, total: candidates.length };
}
