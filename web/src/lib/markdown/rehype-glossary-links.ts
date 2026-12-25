import type { Element, ElementContent, Root, RootContent, Text } from "hast";
import { splitPhrases } from "@/lib/phrase/split-phrases";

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

/**
 * 太字にしていない項目で、語と説明を分ける「：」の前に置ける長さ。
 * 読みや言い換えのかっこ（「PFI（Private Finance Initiative）」）を外してから数える
 */
const MAX_PLAIN_TERM_LENGTH = 20;
const PLAIN_TERM = /^([^：:。、]{1,80})[：:]/u;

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
    const label = PLAIN_TERM.exec(first.value.trimStart())?.[1];
    if (!label) return null;
    return glossaryTermOf(label).length <= MAX_PLAIN_TERM_LENGTH ? label : null;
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
 * 見出し・既存のリンク・コードの中は変えない。id が消されないよう rehype-sanitize より後、
 * 文節の切れ目（rehype-phrase-breaks）より前に使う。
 *
 * extraWords を渡すと、本文に出てくるのに「ことばの説明」に無い言葉を、その後ろに足してから結ぶ。
 */
export function rehypeGlossaryLinks({
  extraWords = [],
}: {
  extraWords?: readonly ExtraWord[];
} = {}) {
  return (tree: Root) => {
    addExtraWords(tree, extraWords);
    linkGlossaryTerms(tree);
  };
}

export type ExtraWord = { word: string; kana?: string; text: string };

/** 足す言葉の数の上限（要約の説明より多くならないように） */
const MAX_EXTRA_WORDS = 4;

const HAN = /\p{Script=Han}/u;

/** 「ことばの説明」の欄（見出しの次の section）と、見出しの位置 */
function findGlossary(tree: Root) {
  const headingIndex = tree.children.findLastIndex(
    (c) => isElement(c, "h2") && textOf(c).trim() === GLOSSARY_HEADING
  );
  if (headingIndex < 0) return null;
  const section = tree.children
    .slice(headingIndex + 1)
    .find((c): c is Element => c.type === "element");
  return section?.tagName === "section" ? { headingIndex, section } : null;
}

/** リンクを付ける所（見出し・リンクなどの外）の文だけを集める */
function linkableText(node: RootContent | ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type !== "element" || SKIP_TAGS.has(node.tagName)) return "\n";
  return node.children.map(linkableText).join("");
}

export function addExtraWords(
  tree: Root,
  extraWords: readonly ExtraWord[]
): void {
  const glossary = findGlossary(tree);
  if (!glossary || extraWords.length === 0) return;
  const list = glossary.section.children.findLast(
    (c): c is Element => c.type === "element" && c.tagName === "ul"
  );
  if (!list) return;

  const explained = list.children.flatMap((li) => {
    const label =
      li.type === "element" && li.tagName === "li" && leadingTermLabel(li);
    return label ? [label] : [];
  });
  const byWord = new Map(extraWords.map((w) => [w.word, w]));
  // 要約で説明している長い語の一部（「一般会計補正予算」の「補正予算」）には足さない
  const pattern = new RegExp(
    [...byWord.keys(), ...explained.map(glossaryTermOf)]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|"),
    "gu"
  );
  const text = tree.children
    .slice(0, glossary.headingIndex)
    .map(linkableText)
    .join("\n");

  const added = new Set<ExtraWord>();
  for (const match of text.matchAll(pattern)) {
    if (added.size >= MAX_EXTRA_WORDS) break;
    const word = byWord.get(match[0]);
    if (!word || explained.some((label) => label.includes(word.word))) continue;
    // 「損害賠償額」のように、ほかの漢字とつながった語の一部は別の言葉とみなす
    const start = match.index ?? 0;
    const around = [text[start - 1], text[start + word.word.length]];
    if (around.some((c) => c && HAN.test(c))) continue;
    added.add(word);
  }
  for (const { word, kana, text: meaning } of added) {
    list.children.push({
      type: "element",
      tagName: "li",
      properties: {},
      children: [
        {
          type: "element",
          tagName: "strong",
          properties: {},
          children: [
            { type: "text", value: kana ? `${word}（${kana}）` : word },
          ],
        },
        { type: "text", value: `：${meaning}` },
      ],
    });
  }
}

export function linkGlossaryTerms(tree: Root): void {
  const glossary = findGlossary(tree);
  if (!glossary) return;
  const { headingIndex, section } = glossary;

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

  // 「諮問・答申」のようにまとめた見出し語は分けない（「変更」「教育」のような
  // ふつうの語まで、別の項目の説明へのリンクになってしまう）
  const byTerm = new Map(items.map((item) => [item.term, item]));
  // 長い語から当てる（「補正予算」が「予算」より先）
  const pattern = new RegExp(
    [...byTerm.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|"),
    "gu"
  );
  const linked = new Set<GlossaryItem>();

  const body = tree.children.slice(0, headingIndex);
  for (const node of body) {
    if (node.type === "element" && !SKIP_TAGS.has(node.tagName)) {
      visit(node, pattern, byTerm, linked);
    }
  }

  for (const item of items) {
    item.li.properties = { ...item.li.properties, id: termId(item.n) };
    if (!linked.has(item)) continue;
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
          srOnly(`（${item.term}）`),
        ],
      }
    );
  }
}

/** 画面には出さず、画面を読み上げる道具にだけ伝える文（サイトの読み上げでは読まない） */
function srOnly(value: string): Element {
  return {
    type: "element",
    tagName: "span",
    properties: { className: ["sr-only"], dataReadAloudSkip: "" },
    children: [{ type: "text", value }],
  };
}

const WBR: Element = {
  type: "element",
  tagName: "wbr",
  properties: {},
  children: [],
};

function visit(
  node: Element,
  pattern: RegExp,
  byTerm: Map<string, GlossaryItem>,
  linked: Set<GlossaryItem>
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

/** 文を文節に分けたときの切れ目の位置（先頭と末尾は含めない） */
function phraseBoundaries(value: string): Set<number> {
  const boundaries = new Set<number>();
  let offset = 0;
  for (const phrase of splitPhrases(value).slice(0, -1)) {
    offset += phrase.length;
    boundaries.add(offset);
  }
  return boundaries;
}

function splitText(
  text: Text,
  pattern: RegExp,
  byTerm: Map<string, GlossaryItem>,
  linked: Set<GlossaryItem>
): ElementContent[] {
  const out: ElementContent[] = [];
  let last = 0;
  let boundaries: Set<number> | null = null;
  for (const match of text.value.matchAll(pattern)) {
    const term = match[0];
    const item = byTerm.get(term);
    if (!item || linked.has(item)) continue;
    linked.add(item);
    // リンクで文が分かれると、後で文節に分けるときにリンクの前後の切れ目が
    // 消える（keep-all でそこで折り返せなくなる）ので、元の文の切れ目ならここで入れる
    boundaries ??= phraseBoundaries(text.value);
    const start = match.index ?? 0;
    const end = start + term.length;
    if (start > last) {
      out.push({ type: "text", value: text.value.slice(last, start) });
    }
    if (boundaries.has(start)) out.push({ ...WBR });
    out.push({
      type: "element",
      tagName: "a",
      properties: {
        href: `#${termId(item.n)}`,
        id: termRefId(item.n),
        className: ["glossary-term-link"],
      },
      children: [{ type: "text", value: term }, srOnly("（ことばの説明へ）")],
    });
    if (boundaries.has(end)) out.push({ ...WBR });
    last = end;
  }
  if (last === 0) return [text];
  if (last < text.value.length) {
    out.push({ type: "text", value: text.value.slice(last) });
  }
  return out;
}
