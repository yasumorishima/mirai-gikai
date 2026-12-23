import type { Element, ElementContent, Root, RootContent, Text } from "hast";
import { splitPhrases } from "@/lib/phrase/split-phrases";

/** 中の文字を分けない要素（コードは書いたとおりに見せる） */
const SKIP_TAGS = new Set(["pre", "code", "script", "style", "iframe"]);

/**
 * 文を文節に分け、切れ目に <wbr> を入れる rehype プラグイン。
 * 表示側で word-break: keep-all を当てると、文節の切れ目でだけ折り返す
 * （「ありま／せん」のように語の途中で切らない）。
 * <wbr> を消さないよう、rehype-sanitize より後に使う。
 */
export function rehypePhraseBreaks() {
  return (tree: Root) => {
    visit(tree);
  };
}

function visit(node: Root | Element): void {
  const next: (RootContent | ElementContent)[] = [];
  for (const child of node.children) {
    if (child.type === "text") {
      next.push(...splitText(child));
      continue;
    }
    if (
      child.type === "element" &&
      !SKIP_TAGS.has(child.tagName) &&
      !isUnbreakable(child)
    ) {
      visit(child);
    }
    next.push(child);
  }
  node.children = next as typeof node.children;
}

/** 表の中の折らない数・短い語（rehype-table-scroll が印を付ける） */
function isUnbreakable(element: Element): boolean {
  const className = element.properties.className;
  return Array.isArray(className) && className.includes("whitespace-nowrap");
}

function splitText(text: Text): ElementContent[] {
  const phrases = splitPhrases(text.value);
  if (phrases.length <= 1) return [text];
  const out: ElementContent[] = [];
  phrases.forEach((phrase, i) => {
    if (i > 0) {
      out.push({
        type: "element",
        tagName: "wbr",
        properties: {},
        children: [],
      });
    }
    out.push({ type: "text", value: phrase });
  });
  return out;
}
