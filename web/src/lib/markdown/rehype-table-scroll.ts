import type { Element, ElementContent, Root } from "hast";

/** これより列が多い表は、スマホの幅に入りきらないので横に送って読む */
const FIT_COLUMNS = 3;

/**
 * 金額・数量・日付・番地・条番号。途中で折ると読み違えるので折らない。
 * 文の中にあるときも、この部分だけを折らない。全角の数字もある
 */
const NUMBER =
  /(?:令和|平成|昭和)?(?:元|[\d０-９]+)年度?(?:[\d０-９]+月(?:[\d０-９]+日)?)?|[\d０-９]+月[\d０-９]+日|[\d０-９]+番(?:[\d０-９]+号|地?(?:の[\d０-９]+)?)|第[\d０-９]+[条項号](?:の[\d０-９]+)?|[約△▲+＋−-]?[\d０-９][\d０-９,.]*(?:[兆億万千][\d０-９,.]*)*(?:平方メートル|メートル|円|％|%|件|人|か所|床|㎡)?/g;

/** 「第1条」「可決」のような短い語。折ると 1 文字ずつ縦に並んで読みにくい */
const MAX_SHORT_LENGTH = 6;

/** これより短い数は、ますの幅で折れることがないので包まない */
const MIN_NUMBER_LENGTH = 4;

/** 紙では横に送れないので、入りきらないときは折る */
const NO_BREAK = ["whitespace-nowrap", "print:whitespace-normal"];

/** ますの文（画面に出さない読み上げ用の文は除く） */
export function cellText(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type !== "element") return "";
  const className = node.properties.className;
  if (Array.isArray(className) && className.includes("sr-only")) return "";
  return node.children.map(cellText).join("");
}

/** 途中で折らないます（短い語） */
export function isShort(text: string): boolean {
  const value = text.trim();
  return value.length > 0 && value.length <= MAX_SHORT_LENGTH;
}

/** 文を、折らない数と、それ以外に分ける */
export function splitNumbers(
  text: string
): { value: string; isNumber: boolean }[] {
  const out: { value: string; isNumber: boolean }[] = [];
  let last = 0;
  for (const match of text.matchAll(NUMBER)) {
    if (match[0].length < MIN_NUMBER_LENGTH) continue;
    if (match.index > last) {
      out.push({ value: text.slice(last, match.index), isNumber: false });
    }
    out.push({ value: match[0], isNumber: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    out.push({ value: text.slice(last), isNumber: false });
  }
  return out;
}

/** ますの中の数を、折らない span で包む */
function keepNumbers(parent: Element) {
  parent.children = parent.children.flatMap((child): ElementContent[] => {
    if (child.type === "element") {
      keepNumbers(child);
      return [child];
    }
    if (child.type !== "text") return [child];
    return splitNumbers(child.value).map(({ value, isNumber }) => {
      const text: ElementContent = { type: "text", value };
      if (!isNumber) return text;
      return {
        type: "element",
        tagName: "span",
        properties: { className: NO_BREAK },
        children: [text],
      };
    });
  });
}

function elements(parent: Element | Root, tags: string[]): Element[] {
  return (parent.children as ElementContent[]).filter(
    (child): child is Element =>
      child.type === "element" && tags.includes(child.tagName)
  );
}

function addClass(element: Element, names: string[]) {
  const current = element.properties.className;
  element.properties.className = [
    ...(Array.isArray(current) ? current : []),
    ...names,
  ];
}

/** 番号の列（1、2（代表者）、3…）か */
const ROW_NUMBER = /^[\d０-９]+(?:（[^）]*）)?$/;

/**
 * 空の見出しに言葉を入れる。空のままだと、画面読み上げで何の列か分からない
 */
function nameEmptyHeads(table: Element) {
  const [head] = elements(table, ["thead"]).flatMap((g) => elements(g, ["tr"]));
  if (!head) return;
  const body = elements(table, ["tbody"]).flatMap((g) => elements(g, ["tr"]));
  elements(head, ["th"]).forEach((cell, index) => {
    if (cell.children.map(cellText).join("").trim() !== "") return;
    const isNumbers =
      body.length > 0 &&
      body.every((row) => {
        const target = elements(row, ["th", "td"])[index];
        return ROW_NUMBER.test(
          (target?.children ?? []).map(cellText).join("").trim()
        );
      });
    cell.children = [{ type: "text", value: isNumbers ? "番号" : "項目" }];
  });
}

function styleTable(table: Element): boolean {
  nameEmptyHeads(table);
  const rows = elements(table, ["thead", "tbody"]).flatMap((group) =>
    elements(group, ["tr"])
  );
  const columns = Math.max(
    0,
    ...rows.map((row) => elements(row, ["th", "td"]).length)
  );
  const isWide = columns > FIT_COLUMNS;

  if (isWide) addClass(table, ["table-wide"]);
  for (const row of rows) {
    elements(row, ["th", "td"]).forEach((cell, index) => {
      if (isShort(cell.children.map(cellText).join(""))) {
        addClass(cell, NO_BREAK);
      } else {
        keepNumbers(cell);
        if (isWide) {
          addClass(cell, [
            cell.tagName === "th" && index > 0
              ? "min-w-[7em]"
              : "min-w-[8.5em]",
            "print:min-w-0",
          ]);
        }
      }
      // 横に送っても、何の行かが分かるように左の列は止めておく
      if (isWide && index === 0) addClass(cell, ["table-sticky-cell"]);
    });
  }
  return isWide;
}

/**
 * 表を、横に送れる入れ物（TableScroll）で包む rehype プラグイン。
 * 列の多い表が 1 文字ずつ折れたり、金額が途中で折れたりしないようにする。
 */
export function rehypeTableScroll() {
  return (tree: Root) => {
    const visit = (parent: Element | Root) => {
      parent.children = (parent.children as ElementContent[]).map((child) => {
        if (child.type !== "element") return child;
        if (child.tagName !== "table") {
          visit(child);
          return child;
        }
        const isWide = styleTable(child);
        return {
          type: "element",
          tagName: "TableScroll",
          properties: { wide: isWide },
          children: [child],
        } satisfies Element;
      });
    };
    visit(tree);
  };
}
