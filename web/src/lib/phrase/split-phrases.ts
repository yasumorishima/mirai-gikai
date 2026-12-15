import { loadDefaultJapaneseParser } from "budoux";

const parser = loadDefaultJapaneseParser();

/**
 * 日本語の文を、折り返してよい切れ目（文節）で分ける。
 * 分けた文字をつなぐと元の文に戻る。空の文は空の配列。
 */
export function splitPhrases(text: string): string[] {
  if (text === "") return [];
  return parser.parse(text);
}
