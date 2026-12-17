/** 1 回に読ませる長さの上限。長い文を一度に渡すと途中で止まるブラウザがある */
export const SPEECH_CHUNK_MAX = 120;

/** 文の区切り（この文字の後で分ける） */
const SENTENCE_END = /(?<=[。！？!?])/;
/** 長すぎる文を分ける所（この文字の後で分ける） */
const CLAUSE_END = /(?<=[、，,：:])/;

/**
 * 読み上げる文を、ブラウザの読み上げに渡す単位に分ける。
 * 行（見出し・段落・表のます）ごとに区切って間を空け、行の中は文ごとに分ける。
 * 上限より長い文は読点で、それでも長ければ上限の長さで切る。
 * 空の行と、すぐ前と同じ行（題名と本文の見出しなど）は読まない。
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
    line
      .split(SENTENCE_END)
      .flatMap((sentence) => splitLong(sentence.trim(), maxLength))
      .filter((chunk) => chunk !== "")
  );
}

function splitLong(sentence: string, maxLength: number): string[] {
  if (sentence.length <= maxLength) return [sentence];
  const chunks: string[] = [];
  let current = "";
  for (const clause of sentence.split(CLAUSE_END)) {
    if (current !== "" && current.length + clause.length > maxLength) {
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
