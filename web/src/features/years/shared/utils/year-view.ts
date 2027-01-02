import { kindOfBill } from "@/features/bills/shared/utils/search-kinds";
import { compareJaNumeric } from "@/lib/utils/compare-ja";

/** 採決がまだの議案に添える言葉 */
export const NOT_DECIDED = "まだ決まっていない";

export type YearBill = {
  id: string;
  name: string;
  bill_number: string | null;
  council_session_id: string | null;
  tags: readonly { id: string }[];
};

export type YearGroupKey =
  | "newRule"
  | "remadeRule"
  | "endedRule"
  | "opinion"
  | "resolution";

/** 一覧で題まで見せる議案の分け方。議案の名前の終わりの言葉で見分ける */
export function yearGroupOf(bill: {
  name: string;
  bill_number: string | null;
}): YearGroupKey | null {
  const kind = kindOfBill(bill);
  if (kind === "petition") return null;
  if (kind === "opinion") {
    return bill.name.endsWith("決議") ? "resolution" : "opinion";
  }
  if (kind !== "ordinance") return null;
  // 今ある条例をまとめて直すための条例。新しい決まりができるわけではない
  if (/関係条例の整備に関する条例の制定$/.test(bill.name)) return null;
  if (/条例の制定$/.test(bill.name)) return "newRule";
  if (/条例の全部改正$/.test(bill.name)) return "remadeRule";
  if (/条例の廃止$/.test(bill.name)) return "endedRule";
  return null;
}

/** 分け方ごとの議案の id（定例会の古い順、同じ回では番号の順） */
export function groupYearBills(
  bills: readonly YearBill[],
  /** 定例会の id（古い順） */
  sessionOrder: readonly string[]
): Record<YearGroupKey, string[]> {
  const groups: Record<YearGroupKey, string[]> = {
    newRule: [],
    remadeRule: [],
    endedRule: [],
    opinion: [],
    resolution: [],
  };
  const orderOf = (bill: YearBill) =>
    sessionOrder.indexOf(bill.council_session_id ?? "");
  const sorted = [...bills].sort(
    (a, b) =>
      orderOf(a) - orderOf(b) ||
      compareJaNumeric(a.bill_number ?? "", b.bill_number ?? "")
  );
  for (const bill of sorted) {
    const key = yearGroupOf(bill);
    if (key) groups[key].push(bill.id);
  }
  return groups;
}

/** 請願 */
export const petitionsOf = (bills: readonly YearBill[]): YearBill[] =>
  bills.filter((b) => kindOfBill(b) === "petition");

/** URL の year。議案のある年だけを受け付け、無ければいちばん新しい年 */
export const pickYear = (
  /** 新しい年が先 */
  years: readonly number[],
  value: string | undefined
): number | undefined =>
  years.find((year) => String(year) === value) ?? years[0];

/** 閉じた欄の一言：「つくる8件（うち否決1件）・なくす2件」。結果は、どの分け方のものか分かるように付ける */
export function describeGroups(
  groups: readonly {
    label: string;
    /** note は、可決でないときの結果 */
    items: readonly { note: string | null }[];
  }[]
): string {
  return groups
    .filter((g) => g.items.length > 0)
    .map(({ label, items }) => {
      const notes = describeCounts(items.flatMap((item) => item.note ?? []));
      return `${label}${items.length}件${notes ? `（うち${notes}）` : ""}`;
    })
    .join("・");
}

/** 「採択4件・不採択16件・取り下げ1件」。order の言葉が先、ほかは出てきた順 */
export function describeCounts(
  labels: readonly string[],
  order: readonly string[] = []
): string {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...new Set([...order, ...counts.keys()])]
    .filter((label) => counts.has(label))
    .map((label) => `${label}${counts.get(label)}件`)
    .join("・");
}

/** 請願の結果の内訳。結果の無いものは「まだ決まっていない」に数え、足すと請願の数になる */
export function describePetitionResults(
  petitionIds: readonly string[],
  /** 定例会の古い順。あとの回の結果を使う */
  results: readonly { label: string; bills: readonly string[] }[]
): string {
  const labelOf = new Map(
    results.flatMap(({ label, bills }) => bills.map((id) => [id, label]))
  );
  return describeCounts(
    petitionIds.map((id) => labelOf.get(id) ?? NOT_DECIDED),
    ["採択", "不採択"]
  );
}
