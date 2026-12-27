import type { Element, ElementContent, Root } from "hast";
import { cellText } from "./rehype-table-scroll";

/** 棒を付けるのは、金額がこの数以上並ぶ一覧だけ（1 つでは比べられない） */
const MIN_AMOUNTS = 2;

/** 0 に近い額でも、棒があることは見えるように（%） */
const MIN_WIDTH = 1;

/** 「市債（市の借入れ）：約3億2,857万円」。名前（説明の（ ）も含む）・額・その後 */
const AMOUNT =
  /^((?:（[^（）]*）|[^（）：:。])+)[：:]\s*(?:合わせて|合計|計)?\s*約?((?:[\d,]+兆)?(?:[\d,]+億)?(?:[\d,]+万)?(?:[\d,]+)?)円([\s\S]*)$/;

/** これより長いものは、名前ではなく文 */
const MAX_NAME_LENGTH = 60;

/** 単価や平均は、総額と長さで比べない */
const RATE = /あたり|平均|単価|1台/;

/**
 * 長さで比べると読み違える一覧の、行の名前。
 * 変える前と後（差が小さく、棒が同じ長さに見える）、ほかの行の内訳、
 * 逆向きに動くお金、残高や上限
 */
const NOT_COMPARABLE =
  /(?:変更|補正|改定)(?:する)?[前後]|^変え[るた]|^(?:今|いま)の|^(?:足|追加)(?:す|した|する|後)|残高|上限|^(?:今まで|いままで|これまで|これから)|[増減](?:える|る|えた|った)額|うち、|のうち|から戻す|取り?崩/;

/** 同じ行に、棒に入らない額がもう 1 つある */
const HAS_ANOTHER = /とは別に/;

/** 額が 1 つに決まらない書き方（「300万円を超える」「3億円 → 4億円」「3億円から4億円に」） */
const NOT_SINGLE = /^\s*(?:→|を超|以上|以下|未満|から|まで|〜|～|のマイナス)/;

/** 金額が「減った分」だと分かる書き方。「4億円減」「約4億円減らします」 */
const DECREASE = /^(?:の|を)?減/;

/** 一覧の前の行で、全部が「減った分」と分かるもの。「減る費目（歳出）」 */
const DECREASE_LIST = /^減る|で減るもの|(?:を|で)減らす(?:分|もの)/;

const UNITS = { 兆: 1e12, 億: 1e8, 万: 1e4 } as const;

export type Amount = { yen: number; isDecrease: boolean };

/** 「1兆2,003億4,500万円」の円より前を、円の数にする */
export function toYen(text: string): number {
  let yen = 0;
  for (const [, digits, unit] of text.matchAll(/([\d,]+)([兆億万])?/g)) {
    const scale = unit ? UNITS[unit as keyof typeof UNITS] : 1;
    yen += Number(digits.replaceAll(",", "")) * scale;
  }
  return yen;
}

export type AmountRow = Amount & { name: string; rest: string };

/** 一覧の 1 行から額を読む。名前のすぐ後に、額が 1 つ書いてあるときだけ */
export function readAmount(line: string): AmountRow | null {
  const match = AMOUNT.exec(line.trim());
  if (!match) return null;
  const [, name, digits, rest] = match;
  if (name.length > MAX_NAME_LENGTH || digits === "" || NOT_SINGLE.test(rest)) {
    return null;
  }
  return {
    name,
    rest,
    yen: toYen(digits),
    isDecrease: DECREASE.test(rest),
  };
}

/** 長さで比べてよい一覧か */
export const isComparable = (rows: readonly AmountRow[]): boolean =>
  !rows.some((r) => NOT_COMPARABLE.test(r.name) || HAS_ANOTHER.test(r.rest));

/** マイナスや赤字の行。棒の長さではプラスと見分けられない */
const SIGNED = /[：:]\s*約?[△▲−-]|円の(?:マイナス|赤字|黒字|損失)/;

/** 中の一覧と、表の中の文は読まない */
const isElement = (node: ElementContent, tag: string): node is Element =>
  node.type === "element" && node.tagName === tag;

/** 中の一覧を除いた、その行の文 */
const lineOf = (item: Element): string =>
  item.children
    .filter((child) => !isElement(child, "ul") && !isElement(child, "ol"))
    .map(cellText)
    .join("");

const bar = ({ yen, isDecrease }: Amount, max: number): Element => ({
  type: "element",
  tagName: "span",
  properties: {
    ariaHidden: "true",
    className: ["amount-bar", ...(isDecrease ? ["amount-bar-less"] : [])],
    style: `width:${Math.max((yen / max) * 100, MIN_WIDTH).toFixed(1)}%`,
  },
  children: [],
});

const NOTE = "棒の長さは、それぞれの一覧の中での、金額の大きさです。";
const DECREASE_NOTE = "枠だけの棒は、減る分です。";

const note = (text: string): Element => ({
  type: "element",
  tagName: "p",
  // 棒と同じく、見えている人のための説明なので読み上げない（額は文に書いてある）
  properties: { ariaHidden: "true", className: ["amount-note"] },
  children: [{ type: "text", value: text }],
});

/**
 * 「- **教育費**：約2,613億円」「- 教育費：約2,613億円」のように金額が並ぶ一覧の、各行の下に棒を付ける rehype プラグイン。
 * 数字だけでは大きさの違いが分かりにくいので、同じ一覧の中のいちばん大きい額を基準に長さで見せる。
 * class と style を消されないよう sanitize の後で使う。
 */
export function rehypeAmountBars() {
  return (tree: Root) => {
    // 同じ説明を一覧ごとに繰り返さないよう、もう出した説明を覚えておく
    visit(tree, new Set());
  };
}

function visit(parent: Root | Element, told: Set<string>): void {
  let lead = "";
  parent.children = (parent.children as ElementContent[]).flatMap((child) => {
    if (child.type !== "element") return [child];
    visit(child, told);
    const before = lead;
    lead = cellText(child).trim();
    if (child.tagName !== "ul") return [child];
    return addBars(child, DECREASE_LIST.test(before), told);
  }) as typeof parent.children;
}

function addBars(
  list: Element,
  isDecreaseList: boolean,
  told: Set<string>
): ElementContent[] {
  const found = list.children.flatMap((item) => {
    if (!isElement(item, "li")) return [];
    const amount = readAmount(lineOf(item));
    if (!amount) return [];
    const isDecrease = amount.isDecrease || isDecreaseList;
    return [{ item, amount: { ...amount, isDecrease } }];
  });
  const lines = list.children.flatMap((item) =>
    isElement(item, "li") ? [lineOf(item)] : []
  );
  if (lines.some((line) => SIGNED.test(line))) return [list];
  if (!isComparable(found.map((r) => r.amount))) return [list];
  const rows = found.filter(
    ({ amount }) => amount.yen > 0 && !RATE.test(amount.name)
  );
  if (rows.length < MIN_AMOUNTS) return [list];
  const max = Math.max(...rows.map((r) => r.amount.yen));
  for (const { item, amount } of rows) {
    // 中に一覧があるときは、その前に置く
    const inner = item.children.findIndex((child) => isElement(child, "ul"));
    const at = inner === -1 ? item.children.length : inner;
    item.children.splice(at, 0, bar(amount, max));
  }
  const hasDecrease = rows.some((r) => r.amount.isDecrease);
  const news = [NOTE, ...(hasDecrease ? [DECREASE_NOTE] : [])].filter(
    (text) => !told.has(text)
  );
  for (const text of news) told.add(text);
  return news.length > 0 ? [note(news.join("")), list] : [list];
}
