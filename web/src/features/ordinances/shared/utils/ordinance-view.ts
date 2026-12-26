import { ordinanceNamesOf } from "@/features/bills/shared/utils/ordinance-history";

export type OrdinanceAction =
  | "つくる"
  | "特例をつくる"
  | "全部を作り直す"
  | "なくす"
  | "変える";

export type OrdinanceBill = {
  id: string;
  name: string;
  bill_number: string | null;
  sessionName: string;
  /** 出された定例会の始まりの日 */
  startDate: string;
  tags: readonly { id: string }[];
};

export type Ordinance = {
  name: string;
  /** 新しい回が先 */
  bills: OrdinanceBill[];
  tags: { id: string }[];
};

/** 議案の名前の終わりの言葉から、条例をどうする議案か */
export function ordinanceActionOf(billName: string): OrdinanceAction {
  // もとの条例はそのままで、期間や人を限った別の決まりを足すもの
  if (/条例の特例に関する条例の制定/.test(billName)) return "特例をつくる";
  if (/条例の制定/.test(billName)) return "つくる";
  if (/の全部改正/.test(billName)) return "全部を作り直す";
  if (/の廃止/.test(billName)) return "なくす";
  return "変える";
}

/** 急ぐなどの理由で市長が先に決め、あとで市会に出したもの（専決処分）か */
export const isAlreadyDecided = (billName: string) =>
  billName.includes("専決処分");

/** 議案を条例の名前ごとにまとめる。新しく議案になった条例が先、同じ回は名前の順 */
export function buildOrdinances(bills: readonly OrdinanceBill[]): Ordinance[] {
  const byName = new Map<string, OrdinanceBill[]>();
  for (const bill of bills) {
    for (const name of ordinanceNamesOf(bill)) {
      byName.set(name, [...(byName.get(name) ?? []), bill]);
    }
  }
  return [...byName]
    .map(([name, own]) => ({
      name,
      bills: own.sort(
        (a, b) =>
          b.startDate.localeCompare(a.startDate) ||
          (a.bill_number ?? "").localeCompare(b.bill_number ?? "", "ja", {
            numeric: true,
          })
      ),
      tags: [
        ...new Set(own.flatMap((bill) => bill.tags.map(({ id }) => id))),
      ].map((id) => ({ id })),
    }))
    .sort(
      (a, b) =>
        b.bills[0].startDate.localeCompare(a.bills[0].startDate) ||
        a.name.localeCompare(b.name, "ja")
    );
}

export const yearOf = (bill: { startDate: string }) =>
  Number(bill.startDate.slice(0, 4));

/** いちばん新しい議案の年（西暦）ごとにまとめる */
export function groupOrdinancesByYear(
  /** 新しい条例が先 */
  ordinances: readonly Ordinance[]
): { year: number; ordinances: Ordinance[] }[] {
  const byYear = new Map<number, Ordinance[]>();
  for (const ordinance of ordinances) {
    const year = yearOf(ordinance.bills[0]);
    byYear.set(year, [...(byYear.get(year) ?? []), ordinance]);
  }
  return [...byYear].map(([year, own]) => ({ year, ordinances: own }));
}

/** 打った言葉のどれも、条例の名前か議案の題名に入っている条例 */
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
      ...ordinance.bills.map((bill) => titleOf(bill.id) ?? ""),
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
