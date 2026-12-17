/**
 * 1 回に読ませる長さの上限。ネットの声（Chrome の Google の声など）は 1 回の発話が
 * 約 15 秒を超えると黙って止まるので、日本語をゆっくり読んでも 10 秒ほどに収まる長さにする
 */
export const SPEECH_CHUNK_MAX = 60;

/** 文の終わり（この字の後で分ける） */
const SENTENCE_END = new Set(["。", "！", "？", "!", "?"]);
/** 長すぎる文を分ける所（この字の後で分ける） */
const CLAUSE_END = new Set(["、", "，", "："]);
/** 数の中にも出る区切り（1,332・10:30）。前後が数字でないときだけ分ける */
const ASCII_CLAUSE_END = new Set([",", ":"]);

const isDigit = (ch: string | undefined) => ch !== undefined && /\d/.test(ch);

/**
 * 区切りの字の後で分ける（区切りの字は前の方に残す）。
 * 古い Safari が読めない正規表現の後読みを使わずに分ける。
 */
function splitAfter(
  text: string,
  isEnd: (chars: string[], i: number) => boolean
): string[] {
  const chars = Array.from(text);
  const parts: string[] = [];
  let current = "";
  chars.forEach((ch, i) => {
    current += ch;
    if (isEnd(chars, i)) {
      parts.push(current);
      current = "";
    }
  });
  if (current !== "") parts.push(current);
  return parts;
}

/**
 * 読み上げる文を、ブラウザの読み上げに渡す単位に分ける。
 * 行（見出し・段落・表のます）ごとに区切って間を空け、行の中は文ごとに分ける。
 * 上限より長い文は読点で、それでも長ければ上限の長さで切る。
 * 空の行と、すぐ前と同じ行は読まない。
 */
export function splitForSpeech(
  text: string,
  maxLength: number = SPEECH_CHUNK_MAX
): string[] {
  const lines: string[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (line === "" || line === lines.at(-1)) continue;
    lines.push(line);
  }
  return lines.flatMap((line) =>
    splitAfter(line, (chars, i) => SENTENCE_END.has(chars[i]))
      .flatMap((sentence) => splitLong(sentence.trim(), maxLength))
      .filter((chunk) => chunk !== "")
  );
}

function splitLong(sentence: string, maxLength: number): string[] {
  if (Array.from(sentence).length <= maxLength) return [sentence];
  const clauses = splitAfter(
    sentence,
    (chars, i) =>
      CLAUSE_END.has(chars[i]) ||
      (ASCII_CLAUSE_END.has(chars[i]) &&
        !(isDigit(chars[i - 1]) && isDigit(chars[i + 1])))
  );
  const chunks: string[] = [];
  let current = "";
  for (const clause of clauses) {
    if (
      current !== "" &&
      Array.from(current).length + Array.from(clause).length > maxLength
    ) {
      chunks.push(current);
      current = "";
    }
    current += clause;
  }
  if (current !== "") chunks.push(current);
  return chunks.flatMap((chunk) => cut(chunk.trim(), maxLength));
}

function cut(chunk: string, maxLength: number): string[] {
  const chars = Array.from(chunk);
  const parts: string[] = [];
  for (let i = 0; i < chars.length; i += maxLength) {
    parts.push(chars.slice(i, i + maxLength).join(""));
  }
  return parts;
}
