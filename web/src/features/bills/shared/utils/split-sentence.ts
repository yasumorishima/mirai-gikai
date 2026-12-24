import { SEARCH_TERMS_MAX, splitSearchTerms } from "./search-query";
import { findKnownWord } from "./search-synonyms";

/** ひらがなだけ・送りがなが付いた形でも、探す言葉になるもの */
const KEEP_WORDS = new Set([
  "ごみ",
  "がん",
  "こども",
  "子ども",
  "たばこ",
  "いじめ",
  "ひきこもり",
]);

/** 「高い」「出し」「上がる」のような、漢字 1 字に送りがなが付いた言葉（探す言葉にしない） */
const VERB_LIKE = /^\p{Script=Han}\p{Script=Hiragana}{1,2}$/u;
const HAS_MEANING = /[\p{Script=Han}\p{Script=Katakana}\p{L}\p{N}]/u;
const ONLY_HIRAGANA = /^[\p{Script=Hiragana}ー]+$/u;
const ONE_HAN = /^\p{Script=Han}$/u;

function isSearchWord(segment: string): boolean {
  if (KEEP_WORDS.has(segment)) return true;
  return (
    segment.length >= 2 &&
    HAS_MEANING.test(segment) &&
    !VERB_LIKE.test(segment) &&
    !ONLY_HIRAGANA.test(segment)
  );
}

type Piece = { text: string; known: boolean };

/** 対応表の言葉を先に取り出し、残りを辞書の切れ目で分ける */
function toPieces(text: string): Piece[] {
  if (!text) return [];
  const known = findKnownWord(text);
  if (!known) {
    const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
    return [...segmenter.segment(text)].map(({ segment }) => ({
      text: segment,
      known: false,
    }));
  }
  const end = known.at + known.length;
  return [
    ...toPieces(text.slice(0, known.at)),
    { text: text.slice(known.at, end), known: true },
    ...toPieces(text.slice(end)),
  ];
}

/**
 * 文のように打たれたもの（「保育園の料金」「給食無償化」）を、探せる言葉に分ける。
 *
 * 言葉の切れ目は Intl.Segmenter（Node に入っている辞書）で見つける。
 * 対応表の言葉（「敬老パス」）は切らない。漢字 1 字は前の言葉に付ける
 * （「保育」＋「園」、「給食」＋「費」。前に無ければ後ろに）。
 * そのまま探して 1 件も無かったときだけ使う（切り方がおかしくても、悪くならない）。
 */
export function splitSentence(query: string): string[] {
  const words: string[] = [];
  for (const term of splitSearchTerms(query)) {
    // 前の言葉にすぐ続いているか（間に「の」や「が」があれば付けない）
    let joined = false;
    // 言葉の前に付く漢字 1 字（「再」＋「開発」）
    let prefix = "";
    for (const { text, known } of toPieces(term)) {
      if (joined && !known && ONE_HAN.test(text)) {
        words[words.length - 1] += text;
        continue;
      }
      joined = known || isSearchWord(text);
      if (joined) words.push(prefix + text);
      prefix = !joined && ONE_HAN.test(text) ? text : "";
    }
  }
  return [...new Set(words)].slice(0, SEARCH_TERMS_MAX);
}
