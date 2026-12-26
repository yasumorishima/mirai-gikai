import { splitPhrases } from "./split-phrases";

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ESCAPES[char]);

/** 文を文節に分け、切れ目に <wbr> を入れた HTML（文の中の記号は、記号のまま出るように直す） */
export const phraseHtml = (text: string): string =>
  splitPhrases(text).map(escapeHtml).join("<wbr>");
