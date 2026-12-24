import { combineSearchTerms } from "./search-query";
import { searchVariants } from "./search-synonyms";

export type SearchFound<T> = {
  candidates: T[];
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
 * 1. 題と短い説明を、打たれた言葉とほかの書き方で探す
 * 2. 打たれた言葉そのものが 1 に無ければ、打たれた言葉だけ本文も見る
 *    （「母子家庭」が本文だけにある議案を、「ひとり親」の議案で隠さない）
 * 3. それでも 1 件も無ければ、ほかの書き方でも本文を見る
 *
 * 本文には議案の中心ではない言葉も多いので、はじめからは見ない。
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
  if (typedFound || terms.length === 0) {
    return { ...inTitle, inBody: false, typedFound };
  }

  const typedBodies = await Promise.all(terms.map(byBody));
  const withTyped = title.map(({ typed, others }, i) => ({
    typed: [...typed, ...typedBodies[i]],
    others,
  }));
  let found = combineSearchTerms(withTyped);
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
  const titleIds = new Set(inTitle.candidates.map((bill) => bill.id));
  return {
    ...found,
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
