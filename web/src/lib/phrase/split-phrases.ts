// "budoux" の入口から読むと、使わない HTML の解析器とほかの言語の表（合わせて 400KB）まで
// 全部のページのサーバーに載り、起動のたびに計算がかかる。要る 2 つのファイルだけを読む。
// budoux の版を上げるときは、loadDefaultJapaneseParser の使う表が同じかを見る
import { model as jaModel } from "../../../node_modules/budoux/module/data/models/ja.js";
import { Parser } from "../../../node_modules/budoux/module/parser.js";

const parser = new Parser(jaModel);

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

/**
 * 途中で分けると別の言葉に見える、または読み上げで切れてしまう言葉（会派・施設・土地の名前など）
 */
const WHOLE_WORDS =
  /全会一致|よこはま|横浜の風|こども園|万騎が原|[\p{Script=Han}\p{Script=Hiragana}]が丘/gu;

/** 分けない言葉の中にあたる、文の頭からの位置 */
function insideWords(text: string): ReadonlySet<number> {
  const inside = new Set<number>();
  for (const { index, 0: word } of text.matchAll(WHOLE_WORDS)) {
    for (let i = 1; i < word.length; i++) inside.add(index + i);
  }
  return inside;
}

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
  const inside = insideWords(text);
  let at = 0;
  for (const phrase of parser.parse(text)) {
    const last = phrases.at(-1);
    const start = at;
    at += phrase.length;
    if (
      last !== undefined &&
      (isInsideNumber(last, phrase) ||
        isBeforeNumber(last, phrase) ||
        inside.has(start))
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
