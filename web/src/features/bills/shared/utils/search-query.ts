import { compareJaNumeric } from "@/lib/utils/compare-ja";

/** 1 回の検索で受け付ける長さと語の数。長い貼り付けで問い合わせが増えないように切る。 */
export const SEARCH_QUERY_MAX_LENGTH = 50;
export const SEARCH_TERMS_MAX = 3;

/**
 * 入力を検索用にそろえる。
 *
 * 全角英数と半角を同じに扱い（「ＡＩ」と「AI」）、全角スペースも区切りにする。
 * 空なら null（検索しない）。
 */
export function normalizeSearchQuery(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const text = raw
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SEARCH_QUERY_MAX_LENGTH)
    .trim();
  return text.length > 0 ? text : null;
}

/**
 * スペースで区切った語。どれも含む議案だけを出す（「保育 料金」）。
 *
 * `*` は取り除く。Data API（PostgREST）は ILIKE の値の `*` を「何でも」に
 * 置き換え、逃がす方法が無いため（`*` だけで全件に当たってしまう）。
 */
export function splitSearchTerms(query: string): string[] {
  const terms = query
    .replace(/\*/g, " ")
    .split(" ")
    .filter((t) => t.length > 0);
  return [...new Set(terms)].slice(0, SEARCH_TERMS_MAX);
}

const CLIFF = ["がけや", "がけ緊", "がけ崩", "がけ地", "崖"];
/**
 * ひらがなの短い語で、ほかの言葉の中の字に当たってしまうもの
 * （「思いがけない」「護岸（ごがん）」「どうつくる」）。続きの字まで付けて探す
 */
const PARTIAL_WORDS: Readonly<Record<string, readonly string[]>> = {
  がけ: CLIFF,
  崖: CLIFF,
  がん: [
    "がん検診",
    "がん撲滅",
    "がん診療",
    "がん治療",
    "がん対策",
    "がん患者",
    "がんゲノム",
    "がんなど",
    "がんの",
    "がんや",
    "がん、",
  ],
  うつ: ["うつ病", "抑うつ", "産後うつ"],
};

/**
 * 「水道料金」が「下水道料金」の中の字に当たったもの。別の話なので、語がそれだけで出てくる議案に絞る。
 * 当たった文のどれかに、前に「下」の付かない語があれば true
 */
export const WATER = /^水道/;
export function hasOwnWord(texts: readonly string[], word: string): boolean {
  return texts.some((text) =>
    text.normalize("NFKC").replaceAll(`下${word}`, "").includes(word)
  );
}

/** 1 つの語を探すときの、文字の並び（ふつうは、その語のまま） */
export function searchForms(word: string): readonly string[] {
  return PARTIAL_WORDS[word] ?? [word];
}

/**
 * 説明の本文を探すときの、語の書き方（半角と全角）。
 *
 * 本文には NFKC でそろえた写しの列が無く、「ＹＭＣＡ」のように全角で書かれた名前が
 * 半角の語では当たらないため、英数字のある語は全角でも探す。
 * 「50％」のように、数字は半角で記号だけ全角の書き方も多いので、それも探す。
 */
export function bodySearchForms(term: string): string[] {
  const toWide = (chars: RegExp) =>
    term.replace(chars, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0));
  return [...new Set([term, toWide(/%/g), toWide(/[A-Za-z0-9%-]/g)])];
}

/**
 * 部分一致（ILIKE）の形にする。
 *
 * `%` と `_` は ILIKE では「何でも」の意味になるので、打たれた文字として
 * 扱うためにバックスラッシュで逃がす（Postgres の既定の逃がし文字）。
 */
export function toIlikePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** 1 語の候補：打たれた語で当たった議案と、ほかの書き方で当たった議案 */
export type SearchTermHits<T> = {
  typed: readonly T[];
  others: readonly { word: string; bills: readonly T[] }[];
};

/**
 * 語ごとの候補を合わせる。語の中では「どれかの書き方」、語どうしでは「どの語も」。
 *
 * alsoFound は、その書き方のおかげで結果に入った議案がある書き方だけ
 * （打たれた語だけで見つかる議案しか無い書き方は、画面で知らせない）。
 */
export function combineSearchTerms<T extends { id: string }>(
  perTerm: readonly SearchTermHits<T>[]
): { candidates: T[]; alsoFound: string[] } {
  if (perTerm.length === 0) return { candidates: [], alsoFound: [] };
  const merged = perTerm.map(({ typed, others }) => {
    const byId = new Map(typed.map((bill) => [bill.id, bill]));
    for (const { bills } of others) {
      for (const bill of bills) byId.set(bill.id, bill);
    }
    return byId;
  });
  const candidates = [...merged[0].values()].filter((bill) =>
    merged.every((byId) => byId.has(bill.id))
  );
  const found = new Set(candidates.map((bill) => bill.id));
  const alsoFound = perTerm.flatMap(({ typed, others }) => {
    const typedIds = new Set(typed.map((bill) => bill.id));
    return others
      .filter(({ bills }) =>
        bills.some(({ id }) => found.has(id) && !typedIds.has(id))
      )
      .map(({ word }) => word);
  });
  return { candidates, alsoFound: [...new Set(alsoFound)] };
}

export type SearchCandidate = {
  id: string;
  name: string;
  council_session_id: string | null;
};

/**
 * 候補を新しい定例会から順に並べる。
 *
 * 同じ定例会の中は議案名の番号順（「市第2号」が「市第10号」より先）。
 * 名前も同じなら id の順（ページを分けても、重なりや抜けが出ないように）。
 */
export function rankSearchCandidates(
  candidates: readonly SearchCandidate[],
  sessionStartById: ReadonlyMap<string, string>
): SearchCandidate[] {
  const startOf = (c: SearchCandidate) =>
    (c.council_session_id && sessionStartById.get(c.council_session_id)) || "";
  return [...candidates].sort((a, b) => {
    const byDate = startOf(b).localeCompare(startOf(a));
    if (byDate !== 0) return byDate;
    const byName = compareJaNumeric(a.name, b.name);
    if (byName !== 0) return byName;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
