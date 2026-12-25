import type { BillKind } from "@/config/bill-kind-images";

/**
 * 議案の種別（絵を選ぶのに使う）。議案の名前と番号から決める。
 * 条例やその他（計画の策定・町の区域など）は種別の絵を出さず、テーマの絵にするので null。
 * 市のページの「種類」の欄はデータベースに入れていないので、名前で見る。
 */

/** 上から順に見て、最初に合ったもの（例：「補正予算…の専決処分報告」は予算、「和解についての専決処分報告」は訴え・和解） */
const RULES: readonly {
  kind: BillKind;
  test: (name: string, number: string) => boolean;
}[] = [
  // 「決算市第1号」のような番号と、「…歳入歳出決算」「…決算報告書」の名前。
  // 水道などの「利益の処分」も決算と一緒に出す議案（財産の処分ではない）
  {
    kind: "settlement",
    test: (name, number) =>
      number.startsWith("決算") || /決算|利益の処分/.test(name),
  },
  // 請願・陳情は番号で分かる（名前は「…について」で種類が読めない）
  {
    kind: "petition",
    test: (_, number) => /請願|陳情/.test(number),
  },
  { kind: "opinion", test: (name) => name.includes("意見書") },
  { kind: "budget", test: (name) => /予算|繰越計算書/.test(name) },
  { kind: "contract", test: (name) => name.includes("契約") },
  { kind: "manager", test: (name) => name.includes("指定管理者") },
  { kind: "dispute", test: (name) => /訴え|和解|損害賠償|調停/.test(name) },
  // 「同意」は人事以外（首都高の事業の変更への同意など）にも使うので見ない
  { kind: "personnel", test: (name) => /選任|任命|推薦/.test(name) },
  // 「市道」だけで見ると「横浜市道路占用料条例」の「市道路」に当たるので、路線の認定・廃止で見る
  { kind: "road", test: (name) => /路線の認定|路線の廃止|市道路線/.test(name) },
  // 「土地」だけで見ると「土地区画整理事業施行条例」に当たるので、取得・処分・交換で見る
  {
    kind: "property",
    test: (name) => /財産|の取得|の処分|の減額貸付け|交換/.test(name),
  },
];

export function getBillKind(bill: {
  name: string;
  bill_number: string | null;
}): BillKind | null {
  const number = bill.bill_number ?? "";
  return RULES.find((rule) => rule.test(bill.name, number))?.kind ?? null;
}
