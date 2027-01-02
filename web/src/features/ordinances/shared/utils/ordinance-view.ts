import type { BillStatusEnum } from "@/features/bills/shared/types";
import {
  type OrdinanceAction,
  ordinancesOfBill,
} from "@/features/bills/shared/utils/ordinance-history";
import {
  NO_ORDINANCE_SOURCE,
  type OrdinanceSource,
} from "@/features/bills/shared/utils/ordinance-source";
import { compareJa, compareJaNumeric } from "@/lib/utils/compare-ja";

export type OrdinanceBill = {
  id: string;
  name: string;
  bill_number: string | null;
  status: BillStatusEnum;
  status_note: string | null;
  sessionName: string;
  /** 出された定例会の始まりの日 */
  startDate: string;
  tags: readonly { id: string }[];
};

/** 1 つの条例から見た議案 */
export type OrdinanceChangeBill = OrdinanceBill & {
  action: OrdinanceAction;
  /** この議案で条例の名前も変わるときの、新しい名前 */
  newName?: string;
  /** 議案の名前に、この条例の名前が出ているか */
  named: boolean;
  /** 同じ議案で変わる条例の数（この条例も入れる） */
  together: number;
};

export type Ordinance = {
  /** いちばん新しい名前 */
  name: string;
  /** 前の名前（新しい順）。その名前のときの議案も bills に入れる */
  formerNames: string[];
  /** 新しい回が先 */
  bills: OrdinanceChangeBill[];
  tags: { id: string }[];
};

/** 急ぐなどの理由で市長が先に決め、あとで市会に出したもの（専決処分）か */
export const isAlreadyDecided = (billName: string) =>
  billName.includes("専決処分");

/** 議案を条例の名前ごとにまとめる。新しく議案になった条例が先、同じ回は名前の順 */
export function buildOrdinances(
  bills: readonly OrdinanceBill[],
  /** 議案の PDF から読んだ、変わる条例 */
  source: OrdinanceSource = NO_ORDINANCE_SOURCE
): Ordinance[] {
  const byName = new Map<string, OrdinanceChangeBill[]>();
  for (const bill of bills) {
    const own = ordinancesOfBill(bill, source);
    for (const { nameNow, action, newName, named } of own) {
      const change = {
        ...bill,
        action,
        newName,
        named,
        together: own.length,
      };
      byName.set(nameNow, [...(byName.get(nameNow) ?? []), change]);
    }
  }
  return [...byName]
    .map(([name, own]) => ({
      name,
      formerNames: source.formerNames(name),
      bills: own.sort(
        (a, b) =>
          b.startDate.localeCompare(a.startDate) ||
          compareJaNumeric(a.bill_number ?? "", b.bill_number ?? "")
      ),
      tags: tagsOf(own),
    }))
    .sort(
      (a, b) =>
        b.bills[0].startDate.localeCompare(a.bills[0].startDate) ||
        compareJa(a.name, b.name)
    );
}

/** まとめて変えた議案のテーマは、ほかの条例のものかもしれないので、名前の出ている議案があればそちらで決める */
function tagsOf(bills: readonly OrdinanceChangeBill[]): { id: string }[] {
  const named = bills.filter((bill) => bill.named);
  const from = named.length > 0 ? named : bills;
  return [
    ...new Set(from.flatMap((bill) => bill.tags.map(({ id }) => id))),
  ].map((id) => ({ id }));
}

export const yearOf = (bill: { startDate: string }) =>
  Number(bill.startDate.slice(0, 4));

/** いちばん新しい議案の年（西暦）ごとにまとめる。扱いで絞っていれば、その扱いの議案の年で分ける */
export function groupOrdinancesByYear(
  /** 新しい条例が先 */
  ordinances: readonly Ordinance[],
  action?: OrdinanceActionFilter
): { year: number; ordinances: Ordinance[] }[] {
  const byYear = new Map<number, Ordinance[]>();
  for (const ordinance of ordinances) {
    const year = yearOf(
      ordinance.bills.find((b) => action?.actions.includes(b.action)) ??
        ordinance.bills[0]
    );
    byYear.set(year, [...(byYear.get(year) ?? []), ordinance]);
  }
  return [...byYear]
    .sort(([a], [b]) => b - a)
    .map(([year, own]) => ({ year, ordinances: own }));
}

/** 「つくる」などの絞り込み。住所の ?action= に使う名前 */
export const ORDINANCE_ACTIONS: readonly {
  id: string;
  label: string;
  actions: readonly OrdinanceAction[];
}[] = [
  { id: "make", label: "つくる", actions: ["つくる"] },
  { id: "change", label: "変える", actions: ["変える", "特例をつくる"] },
  { id: "remake", label: "全部を作り直す", actions: ["全部を作り直す"] },
  { id: "end", label: "なくす", actions: ["なくす"] },
];

export type OrdinanceActionFilter = (typeof ORDINANCE_ACTIONS)[number];

export const pickOrdinanceAction = (
  id: string | undefined
): OrdinanceActionFilter | undefined =>
  ORDINANCE_ACTIONS.find((a) => a.id === id);

/** その扱いの議案が 1 件でも出された条例 */
export const ordinancesWithAction = (
  ordinances: readonly Ordinance[],
  { actions }: OrdinanceActionFilter
): Ordinance[] =>
  ordinances.filter((o) => o.bills.some((b) => actions.includes(b.action)));

/** 打った言葉のどれも、条例の名前か、その条例の名前が出ている議案の題名に入っている条例 */
export function searchOrdinances(
  ordinances: readonly Ordinance[],
  /** normalizeSearchQuery でそろえた言葉 */
  query: string,
  titleOf: (billId: string) => string | undefined
): Ordinance[] {
  const terms = query.toLowerCase().split(" ").filter(Boolean);
  return ordinances.filter((ordinance) => {
    const text = [
      ordinance.name,
      ...ordinance.formerNames,
      ...ordinance.bills.map((bill) =>
        bill.named ? (titleOf(bill.id) ?? "") : ""
      ),
    ]
      .join("\n")
      .normalize("NFKC")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

/** 「横浜市」はどの条例にも付くので、一覧では省いて違いを見やすくする。
 * 「横浜市の…」「横浜市が…」「横浜市における…」は、省くと助詞から始まるので残す */
export const shortOrdinanceName = (name: string) =>
  name.replace(/^横浜市(?!会|立|営|長|の|が(?!ん)|における)/, "");

/**
 * 年ごとの議案を、初めから見せる年と、畳む古い年に分ける（年の途中では分けない）。
 * 畳む分が少ないときは分けない（畳んでも短くならない）
 */
export function splitOldYears<T extends { bills: readonly unknown[] }>(
  /** 新しい年が先 */
  years: readonly T[],
  /** 初めから見せる議案の、およその数 */
  first: number
): { recent: T[]; old: T[] } {
  let count = 0;
  const cut = years.findIndex((year) => {
    const full = count >= first;
    count += year.bills.length;
    return full;
  });
  const old = cut < 0 ? [] : years.slice(cut);
  return old.reduce((sum, year) => sum + year.bills.length, 0) < 3
    ? { recent: [...years], old: [] }
    : { recent: years.slice(0, cut), old };
}
