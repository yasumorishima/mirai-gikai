import { loadDefaultJapaneseParser } from "budoux";

const parser = loadDefaultJapaneseParser();

/** 行の頭に来ると読みにくい記号（前の文節に付ける） */
const NOT_AT_LINE_START = /^[：:、。，．！？・ー）)」』】〕》〉]+/;

/** 行の終わりに残ると読みにくい記号（次の文節に付ける） */
const NOT_AT_LINE_END = /[（(「『【〔《〈]+$/;

/** 数の途中（「令和1／3年」「1,／000円」）か */
const isInsideNumber = (before: string, after: string) =>
  /[\d０-９][,，.．]?$/.test(before) && /^[,，.．]?[\d０-９]/.test(after);

/** 数の頭に付く語と数の間（「第／4回」「令和／2年度」）か */
const isBeforeNumber = (before: string, after: string) =>
  /(?:第|令和|平成|昭和|約|西暦)$/.test(before) && /^[\d０-９]/.test(after);

/** 「全会／一致」のように、1 つの言葉の途中か */
const isInsideWord = (before: string, after: string) =>
  before.endsWith("全会") && after.startsWith("一致");

/**
 * 長い文節は、狭い画面で行に入りきらず、終わりの 1 字や「、」だけが次の行に落ちる。
 * 言葉の途中にならない所（「公式サイト／ではありません」）で、もう 1 つ分ける
 */
const LONG_PHRASE = 9;
const splitLong = (phrase: string) =>
  phrase.length < LONG_PHRASE
    ? [phrase]
    : phrase.split(/(?<!ん)(?=では(?:ありま|ない|なく)|でなかった)/);

/**
 * 日本語の文を、折り返してよい切れ目（文節）で分ける。
 * 分けた文字をつなぐと元の文に戻る。空の文は空の配列。
 */
export function splitPhrases(text: string): string[] {
  if (text === "") return [];
  const phrases: string[] = [];
  for (const phrase of parser.parse(text)) {
    const last = phrases.at(-1);
    if (
      last !== undefined &&
      (isInsideNumber(last, phrase) ||
        isBeforeNumber(last, phrase) ||
        isInsideWord(last, phrase))
    ) {
      phrases[phrases.length - 1] += phrase;
      continue;
    }
    const mark = NOT_AT_LINE_START.exec(phrase)?.[0] ?? "";
    if (mark === "" || phrases.length === 0) {
      phrases.push(phrase);
      continue;
    }
    phrases[phrases.length - 1] += mark;
    if (phrase.length > mark.length) phrases.push(phrase.slice(mark.length));
  }
  // 後ろから見て、文節の終わりの始めかっこを次の文節へ移す
  for (let i = phrases.length - 2; i >= 0; i--) {
    const mark = NOT_AT_LINE_END.exec(phrases[i])?.[0] ?? "";
    phrases[i] = phrases[i].slice(0, phrases[i].length - mark.length);
    phrases[i + 1] = mark + phrases[i + 1];
  }
  return phrases.flatMap(splitLong).filter((phrase) => phrase !== "");
}
