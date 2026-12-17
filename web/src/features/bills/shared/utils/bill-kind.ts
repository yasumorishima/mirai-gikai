/**
 * 議案の種別（絵を選ぶのに使う）。議案の名前と番号から決める。
 * 条例やその他（計画の策定・町の区域など）は種別の絵を出さず、テーマの絵にするので null。
 */
export type BillKind =
  | "settlement"
  | "petition"
  | "opinion"
  | "budget"
  | "contract"
  | "manager"
  | "dispute"
  | "personnel"
  | "road"
  | "property";

/** 上から順に見て、最初に合ったもの（例：「補正予算…の専決処分報告」は予算、「和解についての専決処分報告」は訴え・和解） */
const RULES: readonly {
  kind: BillKind;
  test: (name: string, number: string) => boolean;
}[] = [
  // 「決算市第1号」のような番号と、「…歳入歳出決算」「…決算報告書」の名前
  {
    kind: "settlement",
    test: (name, number) => number.startsWith("決算") || name.includes("決算"),
  },
  // 請願・陳情は番号で分かる（名前は「…について」で種類が読めない）
  {
    kind: "petition",
    test: (_, number) => /請願|陳情/.test(number),
  },
  { kind: "opinion", test: (name) => name.includes("意見書") },
  { kind: "budget", test: (name) => name.includes("予算") },
  { kind: "contract", test: (name) => name.includes("契約") },
  { kind: "manager", test: (name) => name.includes("指定管理者") },
  { kind: "dispute", test: (name) => /訴え|和解|損害賠償|調停/.test(name) },
  { kind: "personnel", test: (name) => /選任|任命|同意|推薦/.test(name) },
  { kind: "road", test: (name) => /市道|路線/.test(name) },
  {
    kind: "property",
    test: (name) => /財産|土地|の取得|の処分|交換/.test(name),
  },
];

export function getBillKind(bill: {
  name: string;
  bill_number: string | null;
}): BillKind | null {
  const number = bill.bill_number ?? "";
  return RULES.find((rule) => rule.test(bill.name, number))?.kind ?? null;
}
