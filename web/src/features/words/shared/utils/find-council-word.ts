import { compareJa } from "@/lib/utils/compare-ja";
import { COUNCIL_WORD_GROUPS, type CouncilWord } from "../data/council-words";

const normalize = (text: string) => text.normalize("NFKC").toLowerCase().trim();

const WORDS = new Map<string, CouncilWord>(
  COUNCIL_WORD_GROUPS.flatMap(({ words }) =>
    words.flatMap((word) =>
      [word.word, ...(word.aliases ?? [])].map(
        (name) => [normalize(name), word] as const
      )
    )
  )
);

/** その言葉の説明（全角と半角・大文字と小文字は同じとみなす）。無ければ null */
export function findCouncilWord(name: string): CouncilWord | null {
  return WORDS.get(normalize(name)) ?? null;
}

/** 畳んだままでも、どんな言葉があるか分かる一言（「条例、予算、補正予算など10語」） */
export function wordsGist(words: readonly CouncilWord[], shown = 3): string {
  const names = words
    .slice(0, shown)
    .map(({ word }) => word)
    .join("、");
  return `${names}${words.length > shown ? "など" : "の"}${words.length}語`;
}

const ALL_WORDS = COUNCIL_WORD_GROUPS.flatMap(({ words }) => words);

/** 「市会のことば」のページで、その言葉の所に付ける id */
export const councilWordAnchor = (word: CouncilWord): string =>
  `word-${ALL_WORDS.indexOf(word) + 1}`;

const ROWS = [
  ["あ行", "あいうえお"],
  ["か行", "かきくけこ"],
  ["さ行", "さしすせそ"],
  ["た行", "たちつてと"],
  ["な行", "なにぬねの"],
  ["は行", "はひふへほ"],
  ["ま行", "まみむめも"],
  ["や行", "やゆよ"],
  ["ら行", "らりるれろ"],
  ["わ行", "わをん"],
] as const;

/** カタカナをひらがなにし、「が」は「か」のように濁りを外した読み（並べるため） */
function sortKey({ word, kana }: CouncilWord): string {
  return (kana ?? word)
    .normalize("NFKC")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .normalize("NFD")
    .replace(/[\u3099\u309a]/g, "");
}

/** 五十音の行ごとに、読みの順で並べる（言葉の無い行は出さない） */
export function wordsByKana(
  words: readonly CouncilWord[] = ALL_WORDS
): { row: string; words: CouncilWord[] }[] {
  const sorted = words
    .map((word) => ({ word, key: sortKey(word) }))
    .sort((a, b) => compareJa(a.key, b.key));
  return ROWS.map(([row, letters]) => ({
    row,
    words: sorted
      .filter(({ key }) => letters.includes(key[0]))
      .map(({ word }) => word),
  })).filter((r) => r.words.length > 0);
}

/**
 * 議案の「ことばの説明」に無くても、本文に出てきたら説明を足す言葉。
 * 「予算」「条例」のような短い言葉はどの議案にも出るので、市会に特有のものだけ選ぶ
 */
const SHORT_WORDS_TO_EXPLAIN = new Set([
  "付託",
  "諮問",
  "答申",
  "追認",
  "上程",
  "請願",
]);

/**
 * 長くても足さない言葉。「教育委員会」は市会の常任委員会（こども青少年・教育委員会）の名前に、
 * 「利用料金」は指定管理者でない人が受け取る料金にも出てきて、説明が合わない
 */
const WORDS_NOT_TO_EXPLAIN = new Set(["教育委員会", "利用料金"]);

export const WORDS_TO_EXPLAIN: readonly CouncilWord[] = ALL_WORDS.filter(
  ({ word }) =>
    !WORDS_NOT_TO_EXPLAIN.has(word) &&
    (word.length >= 4 || SHORT_WORDS_TO_EXPLAIN.has(word))
);
