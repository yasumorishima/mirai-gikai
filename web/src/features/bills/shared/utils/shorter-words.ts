const ALL_HAN = /^\p{Script=Han}+$/u;

/**
 * 漢字だけの言葉を短くした形（「宿泊税」→「宿泊」、「最低賃金」→「最低」「賃金」）。
 * 前の組から順に試し、1 件でもあった組だけを使う。
 *
 * 探して 1 件も無かったときの、次に押すボタンの候補。漢字の言葉は 2 字ずつで
 * 切れることが多いので、3 字と 4 字だけを分ける。ほかの言葉は空。
 * 4 字は「超高齢者」のように前に 1 字付いた言葉もあるので、後ろの 3 字を先に試す。
 */
export function shorterWords(word: string): string[][] {
  if (!ALL_HAN.test(word)) return [];
  if (word.length === 3) return [[word.slice(0, 2)]];
  if (word.length === 4) {
    return [[word.slice(1)], [word.slice(0, 2), word.slice(2)]];
  }
  return [];
}
