import { loadDefaultJapaneseParser } from "budoux";

const parser = loadDefaultJapaneseParser();

/** 行の頭に来ると読みにくい記号（前の文節に付ける） */
const NOT_AT_LINE_START = /^[：:、。，．！？・ー）)」』】〕》〉]+/;

/**
 * 日本語の文を、折り返してよい切れ目（文節）で分ける。
 * 分けた文字をつなぐと元の文に戻る。空の文は空の配列。
 */
export function splitPhrases(text: string): string[] {
  if (text === "") return [];
  const phrases: string[] = [];
  for (const phrase of parser.parse(text)) {
    const mark = NOT_AT_LINE_START.exec(phrase)?.[0] ?? "";
    if (mark === "" || phrases.length === 0) {
      phrases.push(phrase);
      continue;
    }
    phrases[phrases.length - 1] += mark;
    if (phrase.length > mark.length) phrases.push(phrase.slice(mark.length));
  }
  return phrases;
}
