import type { Element, ElementContent, Root, RootContent, Text } from "hast";

/** 要約の最後に置く、ことばの説明の見出し */
export const GLOSSARY_HEADING = "ことばの説明";

/** 中の文字にリンクを付けない要素 */
const SKIP_TAGS = new Set([
  "a",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "pre",
  "code",
  "script",
  "style",
  "iframe",
]);

/** 1文字の語は、ほかの語の一部に当たりやすいのでリンクしない */
const MIN_TERM_LENGTH = 2;

export const termId = (n: number) => `term-${n}`;
export const termRefId = (n: number) => `term-ref-${n}`;

/**
 * 「専決処分（せんけつしょぶん）」の読みや「共同企業体（JV）」の言い換えを外し、
 * 本文で探す語にする。全角・半角のかっこのどちらにも合わせる。
 */
export function glossaryTermOf(label: string): string {
  return label
    .trim()
    .replace(/[：:]$/u, "")
    .replace(/[（(][^（）()]*[）)]$/u, "")
    .trim();
}

function textOf(node: RootContent | ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function isElement(node: RootContent, tagName: string): node is Element {
  return node.type === "element" && node.tagName === tagName;
}

/** 太字にしていない項目で、語と説明を分ける「：」の前に置ける長さ */
const MAX_PLAIN_TERM_LENGTH = 20;
const PLAIN_TERM = new RegExp(
  `^([^：:。、]{1,${MAX_PLAIN_TERM_LENGTH}})[：:]`,
  "u"
);

/**
 * 項目の見出し語を返す。「**語**：説明」の太字か、太字の無い「語：説明」の「：」の前
 * （ゆるいリストでは p の中）。どちらでもない行（出典の一文など）は null。
 */
export function leadingTermLabel(li: Element): string | null {
  const first = li.children.find(
    (c) => !(c.type === "text" && c.value.trim() === "")
  );
  if (!first) return null;
  if (first.type === "text") {
    return PLAIN_TERM.exec(first.value.trimStart())?.[1] ?? null;
  }
  if (first.type !== "element") return null;
  if (first.tagName === "strong") return textOf(first);
  if (first.tagName === "p") return leadingTermLabel(first);
  return null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface GlossaryItem {
  term: string;
  li: Element;
  n: number;
}

/**
 * 要約の「ことばの説明」に並ぶ語を、本文で最初に出てくるところからリンクする
 * rehype プラグイン。押すとその語の説明へ移り、説明の側には本文へ戻るリンクを付ける。
 * 見出し・既存のリンク・コードの中は変えない。id が消されないよう rehype-sanitize より後に使う。
 */
export function rehypeGlossaryLinks() {
  return (tree: Root) => {
    linkGlossaryTerms(tree);
  };
}

export function linkGlossaryTerms(tree: Root): void {
  const headingIndex = tree.children.findLastIndex(
    (c) => isElement(c, "h2") && textOf(c).trim() === GLOSSARY_HEADING
  );
  if (headingIndex < 0) return;

  const section = tree.children
    .slice(headingIndex + 1)
    .find((c): c is Element => c.type === "element");
  if (!section || section.tagName !== "section") return;

  const items: GlossaryItem[] = [];
  for (const list of section.children) {
    if (list.type !== "element" || list.tagName !== "ul") continue;
    for (const li of list.children) {
      if (li.type !== "element" || li.tagName !== "li") continue;
      const label = leadingTermLabel(li);
      if (!label) continue;
      const term = glossaryTermOf(label);
      if (term.length < MIN_TERM_LENGTH) continue;
      if (items.some((item) => item.term === term)) continue;
      items.push({ term, li, n: items.length + 1 });
    }
  }
  if (items.length === 0) return;

  // 長い語から当てる（「補正予算」が「予算」より先）
  const byTerm = new Map(items.map((item) => [item.term, item]));
  const pattern = new RegExp(
    [...byTerm.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|"),
    "gu"
  );
  const linked = new Set<string>();

  const body = tree.children.slice(0, headingIndex);
  for (const node of body) {
    if (node.type === "element" && !SKIP_TAGS.has(node.tagName)) {
      visit(node, pattern, byTerm, linked);
    }
  }

  for (const item of items) {
    item.li.properties = { ...item.li.properties, id: termId(item.n) };
    if (!linked.has(item.term)) continue;
    item.li.children.push(
      { type: "text", value: " " },
      {
        type: "element",
        tagName: "a",
        properties: {
          href: `#${termRefId(item.n)}`,
          className: ["glossary-back-link"],
          // 読み上げでは説明の文だけを読む
          dataReadAloudSkip: "",
        },
        children: [
          { type: "text", value: "本文へ戻る" },
          // 「本文へ戻る」が並ぶので、画面を読み上げる道具にはどの語かも伝える
          {
            type: "element",
            tagName: "span",
            properties: { className: ["sr-only"] },
            children: [{ type: "text", value: `（${item.term}）` }],
          },
        ],
      }
    );
  }
}

function visit(
  node: Element,
  pattern: RegExp,
  byTerm: Map<string, GlossaryItem>,
  linked: Set<string>
): void {
  const next: ElementContent[] = [];
  for (const child of node.children) {
    if (child.type === "text") {
      next.push(...splitText(child, pattern, byTerm, linked));
      continue;
    }
    if (child.type === "element" && !SKIP_TAGS.has(child.tagName)) {
      visit(child, pattern, byTerm, linked);
    }
    next.push(child);
  }
  node.children = next;
}

function splitText(
  text: Text,
  pattern: RegExp,
  byTerm: Map<string, GlossaryItem>,
  linked: Set<string>
): ElementContent[] {
  const out: ElementContent[] = [];
  let last = 0;
  for (const match of text.value.matchAll(pattern)) {
    const term = match[0];
    const item = byTerm.get(term);
    if (!item || linked.has(term)) continue;
    linked.add(term);
    const start = match.index ?? 0;
    if (start > last) {
      out.push({ type: "text", value: text.value.slice(last, start) });
    }
    out.push({
      type: "element",
      tagName: "a",
      properties: {
        href: `#${termId(item.n)}`,
        id: termRefId(item.n),
        className: ["glossary-term-link"],
      },
      children: [{ type: "text", value: term }],
    });
    last = start + term.length;
  }
  if (last === 0) return [text];
  if (last < text.value.length) {
    out.push({ type: "text", value: text.value.slice(last) });
  }
  return out;
}
