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
