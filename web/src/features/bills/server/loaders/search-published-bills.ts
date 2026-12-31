import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { CACHE_TAGS, CODE_VERSION, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import type { BillWithContent } from "../../shared/types";
import {
  type BillFilters,
  countFacets,
  countFilters,
  type FacetBill,
  type FacetCounts,
  filterBills,
  resultFiltersOf,
} from "../../shared/utils/bill-filters";
import {
  BILL_NUMBER_NOTE,
  billNumberMatcher,
} from "../../shared/utils/bill-number-query";
import {
  describeSearch,
  describeSplitSearch,
  findSearchCandidates,
  type SearchFound,
} from "../../shared/utils/search-candidates";
import { findSearchKind, kindOfBill } from "../../shared/utils/search-kinds";
import {
  type SearchPageRange,
  searchPageRange,
} from "../../shared/utils/search-page";
import {
  bodySearchForms,
  hasOwnWord,
  rankSearchCandidates,
  searchForms,
  splitSearchTerms,
  toIlikePattern,
  WATER,
} from "../../shared/utils/search-query";
import { shorterWords } from "../../shared/utils/shorter-words";
import { splitSentence } from "../../shared/utils/split-sentence";
import { pickThemeNeighbors } from "../../shared/utils/theme-neighbors";
import { billYearsOf } from "../../shared/utils/ward-years";
import { countYears, type YearCount } from "../../shared/utils/year-counts";
import {
  findBillIdsWithPublicInterview,
  findPublishedBillCandidatesByBody,
  findPublishedBillCandidatesByTerm,
  findPublishedBillHeadlines,
  findPublishedBillsByIds,
  findTagsByBillIds,
} from "../repositories/bill-repository";
import { getBillFacts } from "./get-bill-facts";
import { isSplitVote, withVoteFacts } from "./get-bill-votes";
import { getAllBillWards } from "./get-bill-wards";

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
 * 条件（言葉・テーマ・区・種類・結果・年）の全部に合う公開議案。
 *
 * 言葉は、議案が 2,000 件を超えるためデータベースで探す。語が複数あるときは、
 * どの語も含む議案だけを出す。書き方の違い（「ゴミ」と「ごみ」）と、本文を見るときの決まりは
 * findSearchCandidates に。ほかの条件は、議案ごとの事実（getFacetBills）で絞る。
 *
 * @param filters q は normalizeSearchQuery を通した文字列。ほかは知っている値だけ
 */
export const findBills = async (
  filters: BillFilters,
  page: number
): Promise<BillSearchResult> => {
  const difficultyLevel = await getDifficultyLevel();
  const { bills, searched } = await getSearchedBills(filters.q);
  if (searched?.bills.length === 0) {
    return { ...EMPTY_RESULT, suggestions: searched.suggestions };
  }
  const shown = filterBills(bills, filters);
  const result = await toSearchResult(
    shown.map((b) => b.id),
    difficultyLevel,
    page
  );
  if (!searched) return result;
  const bodyIds = shown.filter((b) => b.bodyOnly).map((b) => b.id);
  return {
    ...result,
    // どう探したかの文は言葉だけの結果について書いてあるので、ほかの条件でも絞ったときは出さない
    note: countFilters(filters) > 1 ? searched.yearNote : searched.note,
    bodyOnly: {
      ids: new Set(bodyIds),
      total: bodyIds.length,
      words: searched.words,
    },
  };
};

/** 条件の全部に合う公開議案の数 */
export async function countBills(filters: BillFilters): Promise<number> {
  const { bills } = await getSearchedBills(filters.q);
  return filterBills(bills, filters).length;
}

/**
 * ふつうの説明を見ている人が言葉で探して 1 件も無いとき、「詳しく」の説明なら見つかる数。
 * もう「詳しく」にしているときは 0
 */
export async function countBillsInDetail(
  filters: BillFilters
): Promise<number> {
  if (!filters.q || (await getDifficultyLevel()) === "hard") return 0;
  const { bills } = await getSearchedBills(filters.q, "hard");
  return filterBills(bills, filters).length;
}

/** 「しぼる」のボタンごとの件数と、年ごとの議案の数 */
export async function getBillFacets(
  filters: BillFilters
): Promise<{ counts: FacetCounts; years: YearCount[] }> {
  const { bills } = await getSearchedBills(filters.q);
  const counts = countFacets(bills, filters);
  const years = await countBillYears(
    filterBills(bills, { ...filters, year: undefined })
  );
  // 賛否の記録が無い年を「0 件」と見せない
  const since =
    filters.result === "split" ? findSearchKind("split")?.since?.year : 0;
  return { counts, years: years.filter(({ year }) => year >= (since ?? 0)) };
}

/** 言葉で見つかった議案（言葉が無ければ全部の公開議案）に、絞るための事実を付ける */
const getSearchedBills = cache(
  async (
    query: string | undefined,
    /** どちらの説明を探すか（書かなければ、いま見ているほう） */
    level?: DifficultyLevelEnum
  ) => {
    const all = await getFacetBills();
    if (!query) {
      return {
        bills: all.map((b) => ({ ...b, bodyOnly: false })),
        searched: null,
      };
    }
    const searched = await _getCachedSearchBills(
      query,
      level ?? (await getDifficultyLevel())
    );
    const byId = new Map(all.map((b) => [b.id, b]));
    return {
      bills: searched.bills.flatMap(({ id, bodyOnly }) => {
        const bill = byId.get(id);
        return bill ? [{ ...bill, bodyOnly }] : [];
      }),
      searched,
    };
  }
);

/** 全部の公開議案の、絞るための事実（新しい定例会から） */
const getFacetBills = cache(async (): Promise<FacetBill[]> => {
  const facts = await getBillFacts();
  const byId = new Map(facts.map((b) => [b.id, b]));
  const wards = getAllBillWards();
  return (await _getCachedRankedBills()).flatMap(({ id, year }) => {
    const bill = byId.get(id);
    if (!bill) return [];
    return [
      {
        id,
        year,
        tags: bill.tags.map((t) => t.id),
        wards: wards[id] ?? [],
        kind: kindOfBill(bill),
        results: resultFiltersOf(bill, isSplitVote(id)),
      },
    ];
  });
});

/** 全部の公開議案の並び（2,000 件を超えるので、開くたびに並べ直さない） */
const _getCachedRankedBills = unstable_cache(
  async (): Promise<BillYear[]> => toRankedBillYears(await getBillFacts()),
  ["ranked-published-bills", CODE_VERSION],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.COUNCIL_SESSIONS],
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
  /** ほかの条件でも絞ったときの文（どう絞っても正しいことだけ） */
  yearNote: string | null;
  words: string[];
  suggestions: { word: string; count: number }[];
};

const _getCachedSearchBills = unstable_cache(
  async (
    query: string,
    difficultyLevel: DifficultyLevelEnum
  ): Promise<SearchedBills> => {
    const isNumber = billNumberMatcher(query);
    if (isNumber) {
      const [facts, sessions] = await Promise.all([
        getBillFacts(),
        getAllCouncilSessions(),
      ]);
      const starts = new Map(sessions.map((s) => [s.id, s.start_date]));
      const bills = await toRankedBillYears(
        facts.filter((b) =>
          isNumber(b.bill_number, starts.get(b.council_session_id ?? ""))
        )
      );
      // 番号の合う議案が無ければ、ふつうの言葉として探す
      if (bills.length > 0) {
        return {
          bills: bills.map((b) => ({ ...b, bodyOnly: false })),
          note: BILL_NUMBER_NOTE,
          yearNote: null,
          words: [query],
          suggestions: [],
        };
      }
    }
    /** 「水道料金」で、題や短い説明に「下水道料金」としか書かれていない議案 */
    const sewerOnly = once(async (word: string) => {
      const ids = (
        await findPublishedBillCandidatesByTerm(
          toIlikePattern(`下${word}`),
          difficultyLevel
        )
      ).map((b) => b.id);
      const [rows, facts] = await Promise.all([
        findPublishedBillHeadlines(ids, difficultyLevel),
        getBillFacts(),
      ]);
      const names = new Map(facts.map((b) => [b.id, b.name]));
      return new Set(
        rows
          .filter(
            (b) =>
              !hasOwnWord([names.get(b.id) ?? "", b.title, b.summary], word)
          )
          .map((b) => b.id)
      );
    });
    const withoutSewer = async <T extends { id: string }>(
      word: string,
      found: Promise<T[]>
    ): Promise<T[]> => {
      if (!WATER.test(word)) return found;
      const [bills, skip] = await Promise.all([found, sewerOnly(word)]);
      return bills.filter((b) => !skip.has(b.id));
    };
    // 分けて探し直すときに、同じ言葉を何度も問い合わせない
    const find = {
      byTitle: once((word: string) =>
        withoutSewer(
          word,
          Promise.all(
            searchForms(word).map((form) =>
              findPublishedBillCandidatesByTerm(
                toIlikePattern(form),
                difficultyLevel
              )
            )
          ).then((found) => found.flat())
        )
      ),
      // 半角と全角の両方に当たった議案の重なりは、combineSearchTerms が id でまとめる
      byBody: once((word: string) =>
        withoutSewer(
          word,
          Promise.all(
            searchForms(word)
              .flatMap(bodySearchForms)
              .map((form) =>
                findPublishedBillCandidatesByBody(
                  toIlikePattern(form),
                  difficultyLevel
                )
              )
          ).then((found) => found.flat())
        )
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
  ["search-published-bills-number-year-water", CODE_VERSION],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [
      CACHE_TAGS.BILLS,
      CACHE_TAGS.INTERVIEW_CONFIGS,
      CACHE_TAGS.COUNCIL_SESSIONS,
    ],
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
  const ids = pickThemeNeighbors(
    filterBills(await getFacetBills(), { tag: tagId }).map((b) => b.id),
    billId,
    exclude
  );
  return (await toSearchResult(ids, await getDifficultyLevel(), 1)).bills;
}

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

/** 年ごとの議案の数（古い年が先・始まった定例会のある年は 0 件でも入れる） */
async function countBillYears(
  bills: readonly BillYear[]
): Promise<YearCount[]> {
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
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);
