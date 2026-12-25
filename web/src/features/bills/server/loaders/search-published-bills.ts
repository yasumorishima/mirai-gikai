import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { BillWithContent } from "../../shared/types";
import { billIdsInWard } from "../../shared/utils/bill-wards";
import {
  describeSearch,
  describeSplitSearch,
  findSearchCandidates,
  type SearchFound,
} from "../../shared/utils/search-candidates";
import {
  findSearchKind,
  type SearchKind,
} from "../../shared/utils/search-kinds";
import {
  type SearchPageRange,
  searchPageRange,
} from "../../shared/utils/search-page";
import {
  bodySearchForms,
  rankSearchCandidates,
  splitSearchTerms,
  toIlikePattern,
} from "../../shared/utils/search-query";
import { shorterWords } from "../../shared/utils/shorter-words";
import { splitSentence } from "../../shared/utils/split-sentence";
import { pickThemeNeighbors } from "../../shared/utils/theme-neighbors";
import { billWardsInYear, billYearsOf } from "../../shared/utils/ward-years";
import { countYears, type YearCount } from "../../shared/utils/year-counts";
import {
  findBillIdsWithPublicInterview,
  findPublishedBillCandidatesByBody,
  findPublishedBillCandidatesByIds,
  findPublishedBillCandidatesByTag,
  findPublishedBillCandidatesByTerm,
  findPublishedBillsByIds,
  findTagsByBillIds,
} from "../repositories/bill-repository";
import { getBillsOfKind } from "./get-bill-kinds";
import { withVoteFacts } from "./get-bill-votes";
import { getAllBillWards } from "./get-bill-wards";
import { getBillIdsOfTheme } from "./get-ward-themes";
import { getWardBillYears } from "./get-ward-years";

export type BillSearchResult = {
  bills: BillWithContent[];
  /** 当たった議案の数（全部のページを合わせた数） */
  total: number;
  /** 出しているページと、何件目から何件目までか */
  range: SearchPageRange;
  /** どう探して見つけたか（ほかの書き方や本文で見つけたとき） */
  note?: string | null;
  /** 説明の本文にだけ出てくる議案（bills の後ろのほうに並ぶ） */
  bodyOnly?: {
    ids: ReadonlySet<string>;
    total: number;
    /** 探した言葉（分けて探したときは、分けた言葉） */
    words: string[];
  };
  /** 1 件も無いとき、分けた言葉ごとの議案の数（ある言葉だけ・押した先で大きく出す数） */
  suggestions?: { word: string; count: number }[];
};

const EMPTY_RESULT: BillSearchResult = {
  bills: [],
  total: 0,
  range: searchPageRange(0, 1),
};

/**
 * 言葉で公開議案を探す（議案名・題・要約の部分一致）。
 *
 * 本家は議案が数十件なので全件を手元で絞るが、横浜は 2,000 件を超えるため
 * データベースで絞る。語が複数あるときは、どの語も含む議案だけを出す。
 * 書き方の違い（「ゴミ」と「ごみ」）と、本文を見るときの決まりは findSearchCandidates に。
 *
 * @param query normalizeSearchQuery を通した文字列
 * @param year 西暦。渡すと、その年の定例会の議案だけ
 */
export const searchPublishedBills = cache(
  async (
    query: string,
    page: number,
    year?: number
  ): Promise<BillSearchResult> => {
    const difficultyLevel = await getDifficultyLevel();
    const { bills, note, yearNote, words, suggestions } =
      await _getCachedSearchBills(query, difficultyLevel);
    if (bills.length === 0) return { ...EMPTY_RESULT, suggestions };
    const result = await toSearchResult(
      idsInYear(bills, year),
      difficultyLevel,
      page
    );
    const bodyIds = idsInYear(
      bills.filter((b) => b.bodyOnly),
      year
    );
    return {
      ...result,
      // どう探したかの文は全部の年の結果について書いてあるので、年で絞ったときは出さない
      note: year ? yearNote : note,
      bodyOnly: { ids: new Set(bodyIds), total: bodyIds.length, words },
    };
  }
);

/** 言葉で見つかった議案の、年ごとの数 */
export const getSearchYears = cache(
  async (query: string): Promise<YearCount[]> => {
    const { bills } = await _getCachedSearchBills(
      query,
      await getDifficultyLevel()
    );
    return countBillYears(bills);
  }
);

/** 同じ言葉の問い合わせを 1 回にする */
function once<T>(find: (word: string) => Promise<T>) {
  const asked = new Map<string, Promise<T>>();
  return (word: string): Promise<T> => {
    const result = asked.get(word) ?? find(word);
    asked.set(word, result);
    return result;
  };
}

type SearchedBills = {
  bills: SearchedBill[];
  note: string | null;
  /** 年で絞ったときの文（どの年でも正しいことだけ） */
  yearNote: string | null;
  words: string[];
  suggestions: { word: string; count: number }[];
};

const _getCachedSearchBills = unstable_cache(
  async (
    query: string,
    difficultyLevel: DifficultyLevelEnum
  ): Promise<SearchedBills> => {
    // 分けて探し直すときに、同じ言葉を何度も問い合わせない
    const find = {
      byTitle: once((word: string) =>
        findPublishedBillCandidatesByTerm(toIlikePattern(word), difficultyLevel)
      ),
      // 半角と全角の両方に当たった議案の重なりは、combineSearchTerms が id でまとめる
      byBody: once(async (word: string) =>
        (
          await Promise.all(
            bodySearchForms(word).map((form) =>
              findPublishedBillCandidatesByBody(
                toIlikePattern(form),
                difficultyLevel
              )
            )
          )
        ).flat()
      ),
    };
    const terms = splitSearchTerms(query);
    const found = await findSearchCandidates(terms, find);
    if (found.candidates.length > 0) {
      return {
        bills: await toSearchedBills(found),
        note: describeSearch(query, found),
        yearNote: null,
        words: terms,
        suggestions: [],
      };
    }
    // 「保育園の料金」のように続けて打たれて 1 件も無いときは、言葉に分けて探し直す
    const words = splitSentence(query);
    if (words.length >= 2) {
      const split = await findSearchCandidates(words, find);
      if (split.candidates.length > 0) {
        const { main, detail } = describeSplitSearch(query, words, split);
        return {
          bills: await toSearchedBills(split),
          note: main + detail,
          yearNote: main,
          words,
          suggestions: [],
        };
      }
    }
    // それでも無ければ、言葉ごとの数を数える（次に押すボタンにする）
    const countWords = async (candidates: string[]) =>
      (
        await Promise.all(
          candidates.map(async (word) => ({
            word,
            count: (await findSearchCandidates([word], find)).candidates.length,
          }))
        )
      ).filter(({ count }) => count > 0);
    const counts = await countWords(words.filter((word) => word !== query));
    // 分けた言葉も無ければ、短くした言葉（「宿泊税」→「宿泊」）を数える
    const countShorter = async (word: string) => {
      for (const group of shorterWords(word)) {
        const found = await countWords(group);
        if (found.length > 0) return found;
      }
      return [];
    };
    const suggestions =
      counts.length > 0
        ? counts
        : (await Promise.all(words.map(countShorter))).flat();
    return {
      bills: [],
      note: null,
      yearNote: null,
      words,
      suggestions,
    };
  },
  // 返す形を変えたら名前も変える（前の形のキャッシュは、デプロイをまたいで残る）
  ["search-published-bills-shorter-groups"],
  {
    revalidate: 600, // 10分
    tags: [
      CACHE_TAGS.BILLS,
      CACHE_TAGS.INTERVIEW_CONFIGS,
      CACHE_TAGS.COUNCIL_SESSIONS,
    ],
  }
);

/**
 * テーマが付いた公開議案（言葉で探すときと同じく、新しい定例会から）。
 *
 * @param tagId 形を確かめた（UUID の）テーマの id
 * @param year 西暦。渡すと、その年の定例会の議案だけ
 */
export const listPublishedBillsByTag = cache(
  async (
    tagId: string,
    page: number,
    year?: number
  ): Promise<BillSearchResult> => {
    const difficultyLevel = await getDifficultyLevel();
    const bills = await _getCachedTagBills(tagId, difficultyLevel);
    return toSearchResult(idsInYear(bills, year), difficultyLevel, page);
  }
);

/**
 * 同じテーマの、出された時期の近い議案（議案のページ用）。
 *
 * @param exclude ページのほかの欄に出ている議案
 */
export async function getThemeNeighbors(
  tagId: string,
  billId: string,
  exclude: ReadonlySet<string>
): Promise<BillWithContent[]> {
  const difficultyLevel = await getDifficultyLevel();
  const ids = pickThemeNeighbors(
    (await _getCachedTagBills(tagId, difficultyLevel)).map((b) => b.id),
    billId,
    exclude
  );
  return (await toSearchResult(ids, difficultyLevel, 1)).bills;
}

/** そのテーマの、年ごとの議案の数 */
export const getThemeYears = cache(
  async (tagId: string): Promise<YearCount[]> =>
    countBillYears(await _getCachedTagBills(tagId, await getDifficultyLevel()))
);

/** その種類の公開議案（新しい定例会から） */
const getKindBillYears = cache(
  async (kind: SearchKind, themeId?: string): Promise<BillYear[]> =>
    toRankedBillYears(
      (await getBillsOfKind(kind)).filter(
        (b) => !themeId || b.tags.some((t) => t.id === themeId)
      )
    )
);

export const listPublishedBillsByKind = cache(
  async (
    kind: SearchKind,
    page: number,
    year?: number,
    /** そのテーマの議案だけに絞る */
    themeId?: string
  ): Promise<BillSearchResult> =>
    toSearchResult(
      idsInYear(await getKindBillYears(kind, themeId), year),
      await getDifficultyLevel(),
      page
    )
);

/** その種類の、年ごとの議案の数 */
export const getKindYears = cache(
  async (kind: SearchKind, themeId?: string): Promise<YearCount[]> =>
    (await countBillYears(await getKindBillYears(kind, themeId))).filter(
      ({ year }) => year >= (findSearchKind(kind)?.since?.year ?? 0)
    )
);

/** 議案と、その定例会が始まった年（分からなければ null） */
type BillYear = { id: string; year: number | null };

/** 言葉で見つかった議案。bodyOnly は、説明の本文にだけ出てくるもの */
type SearchedBill = BillYear & { bodyOnly: boolean };

/** 題や短い説明で見つかった議案を先に、本文にだけ出てくる議案を後ろに並べる */
async function toSearchedBills(
  found: SearchFound<Parameters<typeof rankSearchCandidates>[0][number]>
): Promise<SearchedBill[]> {
  const [inTitle, bodyOnly] = await Promise.all([
    toRankedBillYears(found.candidates),
    toRankedBillYears(found.bodyOnly),
  ]);
  return [
    ...inTitle.map((b) => ({ ...b, bodyOnly: false })),
    ...bodyOnly.map((b) => ({ ...b, bodyOnly: true })),
  ];
}

function idsInYear(bills: BillYear[], year: number | undefined): string[] {
  return bills.filter((b) => !year || b.year === year).map((b) => b.id);
}

/** 年ごとの議案の数（古い年が先・始まった定例会のある年は 0 件でも入れる） */
async function countBillYears(bills: BillYear[]): Promise<YearCount[]> {
  const today = todayInJapan();
  return countYears(
    bills.flatMap((b) => b.year ?? []),
    (await getAllCouncilSessions())
      .filter((s) => s.start_date <= today)
      .map((s) => Number(s.start_date.slice(0, 4)))
  );
}

/** 当たった議案を新しい定例会から並べ、年を付ける */
async function toRankedBillYears(
  candidates: Parameters<typeof rankSearchCandidates>[0]
): Promise<BillYear[]> {
  const [ids, sessions] = await Promise.all([
    toRankedIds(candidates),
    getAllCouncilSessions(),
  ]);
  const years = billYearsOf(candidates, sessions);
  return ids.map((id) => ({ id, year: years[id] ?? null }));
}

/** テーマの議案（新しい定例会から） */
const _getCachedTagBills = unstable_cache(
  async (
    tagId: string,
    difficultyLevel: DifficultyLevelEnum
  ): Promise<BillYear[]> =>
    toRankedBillYears(
      await findPublishedBillCandidatesByTag(tagId, difficultyLevel)
    ),
  ["published-bills-by-tag"],
  {
    revalidate: 600, // 10分
    tags: [
      CACHE_TAGS.BILLS,
      CACHE_TAGS.INTERVIEW_CONFIGS,
      CACHE_TAGS.COUNCIL_SESSIONS,
    ],
  }
);

/**
 * 場所がその区にある公開議案（要約の wards: から・新しい定例会から）。
 *
 * @param ward 区の一覧にあることを確かめた名前
 * @param year 西暦。渡すと、その年の定例会の議案だけ
 */
export const listPublishedBillsByWard = cache(
  async (
    ward: string,
    page: number,
    year?: number,
    /** そのテーマの議案だけに絞る */
    themeId?: string
  ): Promise<BillSearchResult> => {
    const billWards = year
      ? billWardsInYear(getAllBillWards(), await getWardBillYears(), year)
      : getAllBillWards();
    const themeIds = themeId ? await getBillIdsOfTheme(themeId) : null;
    const wardIds = billIdsInWard(billWards, ward).filter(
      (id) => !themeIds || themeIds.has(id)
    );
    if (wardIds.length === 0) return EMPTY_RESULT;
    const difficultyLevel = await getDifficultyLevel();
    // id の並びもキャッシュの鍵に入れる（区の JSON を merge したら、古い結果を使わない）
    const ids = await _getCachedWardIds(wardIds, difficultyLevel);
    return toSearchResult(ids, difficultyLevel, page);
  }
);

const _getCachedWardIds = unstable_cache(
  async (
    ids: string[],
    difficultyLevel: DifficultyLevelEnum
  ): Promise<string[]> => {
    const candidates = await findPublishedBillCandidatesByIds(
      ids,
      difficultyLevel
    );
    return toRankedIds(candidates);
  },
  ["published-bill-ids-by-ward"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);

/** 当たった議案の id を、新しい定例会から並べる（ページを分ける前の全部） */
async function toRankedIds(
  candidates: Parameters<typeof rankSearchCandidates>[0]
): Promise<string[]> {
  if (candidates.length === 0) return [];
  const sessions = await getAllCouncilSessions();
  const startById = new Map(sessions.map((s) => [s.id, s.start_date]));
  return rankSearchCandidates(candidates, startById).map((c) => c.id);
}

/** そのページの分（SEARCH_PAGE_SIZE 件まで）だけ、説明とテーマを付ける */
async function toSearchResult(
  ids: string[],
  difficultyLevel: DifficultyLevelEnum,
  page: number
): Promise<BillSearchResult> {
  if (ids.length === 0) return EMPTY_RESULT;
  const range = searchPageRange(ids.length, page);
  const bills = await _getCachedBills(
    ids.slice(range.from - 1, range.to),
    difficultyLevel
  );
  // 賛否の記録から分かることはキャッシュの外で付ける（賛否の JSON を merge したらすぐ出るように）
  return { bills: withVoteFacts(bills), total: ids.length, range };
}

const _getCachedBills = unstable_cache(
  async (
    ids: string[],
    difficultyLevel: DifficultyLevelEnum
  ): Promise<BillWithContent[]> => {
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

    // 並びは ids の順（新しい定例会から）
    return ids
      .map((id) => byId.get(id))
      .filter((b): b is BillWithContent => b !== undefined);
  },
  ["search-result-bills"],
  {
    revalidate: 600, // 10分
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);
