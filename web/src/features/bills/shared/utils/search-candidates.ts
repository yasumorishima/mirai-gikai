import { combineSearchTerms } from "./search-query";
import { searchVariants } from "./search-synonyms";

/** 題や短い説明で見つかった議案がこれより少なければ、本文にだけ出てくる議案も足す */
export const FEW_TITLE_HITS = 10;

export type SearchFound<T> = {
  candidates: T[];
  /** 題や短い説明には無く、説明の本文にだけ出てくる議案（candidates とは分けて、後ろに出す） */
  bodyOnly: T[];
  /** 打たれた言葉のほかに、議案が見つかった書き方 */
  alsoFound: string[];
  /** 説明の本文を見て見つかった議案があるか */
  inBody: boolean;
  /** 打たれた言葉そのものが、題や短い説明に入った議案があるか */
  typedFound: boolean;
};

type Find<T> = (word: string) => Promise<readonly T[]>;

/**
 * 言葉で議案を探す順番。
 *
 * 1. 題と短い説明を、打たれた言葉とほかの書き方で探す。
 *    少ししか無ければ、打たれた言葉が本文にだけ出てくる議案も、分けて足す
 * 2. 打たれた言葉そのものが 1 に無ければ、打たれた言葉だけ本文も見る
 *    （「母子家庭」が本文だけにある議案を、「ひとり親」の議案で隠さない）
 * 3. それでも 1 件も無ければ、ほかの書き方でも本文を見る
 *
 * 本文には議案の中心ではない言葉も多いので、たくさん見つかったときは見ない。
 */
export async function findSearchCandidates<T extends { id: string }>(
  terms: readonly string[],
  { byTitle, byBody }: { byTitle: Find<T>; byBody: Find<T> }
): Promise<SearchFound<T>> {
  const title = await Promise.all(
    terms.map(async (term) => {
      const variants = searchVariants(term);
      const [typed, ...others] = await Promise.all(
        [term, ...variants].map(byTitle)
      );
      return {
        typed,
        others: variants.map((word, i) => ({ word, bills: others[i] })),
      };
    })
  );
  const inTitle = combineSearchTerms(title);
  const typedFound =
    combineSearchTerms(title.map(({ typed }) => ({ typed, others: [] })))
      .candidates.length > 0;
  const titleIds = new Set(inTitle.candidates.map((bill) => bill.id));
  if (terms.length === 0 || (typedFound && titleIds.size >= FEW_TITLE_HITS)) {
    return { ...inTitle, bodyOnly: [], inBody: false, typedFound };
  }

  const typedBodies = await Promise.all(terms.map(byBody));
  const withTyped = title.map(({ typed, others }, i) => ({
    typed: [...typed, ...typedBodies[i]],
    others,
  }));
  let found = combineSearchTerms(withTyped);
  if (typedFound) {
    const bodyOnly = found.candidates.filter(({ id }) => !titleIds.has(id));
    return { ...inTitle, bodyOnly, inBody: false, typedFound };
  }
  if (found.candidates.length === 0) {
    found = combineSearchTerms(
      await Promise.all(
        withTyped.map(async ({ typed, others }) => ({
          typed,
          others: await Promise.all(
            others.map(async ({ word, bills }) => ({
              word,
              bills: [...bills, ...(await byBody(word))],
            }))
          ),
        }))
      )
    );
  }
  return {
    ...found,
    bodyOnly: [],
    inBody: found.candidates.some((bill) => !titleIds.has(bill.id)),
    typedFound,
  };
}

/** どう探して見つけたかの 1 文。打たれた言葉だけで見つかったら null（言うことが無い） */
export function describeSearch(
  query: string,
  {
    alsoFound,
    inBody,
    typedFound,
  }: Pick<SearchFound<unknown>, "alsoFound" | "inBody" | "typedFound">
): string | null {
  const words = alsoFound.map((word) => `「${word}」`).join("");
  if (typedFound) {
    return words ? `${words}が入った議案も、合わせて出しています。` : null;
  }
  const from = [
    inBody && "説明の本文で見つかった議案",
    words && `${words}が入った議案`,
  ].filter(Boolean);
  if (from.length === 0) return null;
  return `題や短い説明では「${query}」が見つからなかったので、${from.join("と、")}を出しています。`;
}

/**
 * 言葉を分けて探し直したときの文。
 *
 * detail（本文で見つけた・ほかの書き方で見つけた）は全部の年の結果について書いてあるので、
 * 年で絞ったときは main だけを出す。
 */
export function describeSplitSearch(
  query: string,
  words: readonly string[],
  { alsoFound, inBody }: Pick<SearchFound<unknown>, "alsoFound" | "inBody">
): { main: string; detail: string } {
  const quoted = words.map((word) => `「${word}」`).join("と");
  const all = words.length === 2 ? "の両方" : "の全部";
  const body = inBody
    ? "説明の本文にだけ言葉が出てくる議案も入っています。"
    : "";
  const also =
    alsoFound.length > 0
      ? `${alsoFound.map((word) => `「${word}」`).join("")}という書き方でも探しています。`
      : "";
  return {
    main: `「${query}」と続けて書かれた議案は無いので、${quoted}${all}が入った議案を出しています。`,
    detail: body + also,
  };
}
