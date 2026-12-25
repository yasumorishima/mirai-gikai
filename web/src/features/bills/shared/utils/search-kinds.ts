import type { BillKind } from "@/config/bill-kind-images";
import { getBillKind } from "./bill-kind";

/** 「種類で探す」の種類。住所（/search?kind=…）に使う名前 */
export type SearchKind = BillKind | "ordinance" | "split";

export type SearchKindInfo = {
  kind: SearchKind;
  /** ボタンの文字 */
  label: string;
  /** 探した結果の大見出し */
  heading: string;
  /** 件数の下に添える、何の議案かの一言 */
  note: string;
  /** 記録のある最初の年（これより前の年の棒は出さない）と、その断り書き */
  since?: { year: number; note: string };
};

/** ボタンの並びの順 */
export const SEARCH_KINDS: readonly SearchKindInfo[] = [
  {
    kind: "petition",
    label: "請願",
    heading: "請願",
    note: "市民などが、議員の紹介をもらって市会に出したお願いです。",
  },
  {
    kind: "ordinance",
    label: "条例",
    heading: "条例の議案",
    note: "市のきまりを、新しくつくる・変える・やめる議案と報告です。",
  },
  {
    kind: "budget",
    label: "予算",
    heading: "予算の議案",
    note: "1年間のお金の見積もりと、それを途中で変える議案、次の年に繰り越すお金の報告などです。",
  },
  {
    kind: "settlement",
    label: "決算",
    heading: "決算の議案",
    note: "1年間に実際に使ったお金のまとめなどです。",
  },
  {
    kind: "contract",
    label: "契約",
    heading: "契約の議案",
    note: "工事などの契約を結ぶ・変える議案と報告です。",
  },
  {
    kind: "manager",
    label: "指定管理者",
    heading: "指定管理者の議案",
    note: "市の施設の管理を、どの会社や団体に任せるかを決める議案などです。",
  },
  {
    kind: "property",
    label: "財産",
    heading: "財産の議案",
    note: "市が土地や物を買う・売る・貸すなどの議案です。",
  },
  {
    kind: "road",
    label: "道路",
    heading: "道路の議案",
    note: "道を市道にする・市道から外す議案などです。",
  },
  {
    kind: "dispute",
    label: "訴え・和解・賠償",
    heading: "訴え・和解・賠償の議案",
    note: "裁判や話し合い、事故などで払うお金の議案と報告です。",
  },
  {
    kind: "personnel",
    label: "人事",
    heading: "人事の議案",
    note: "副市長や委員などを、だれにするかの議案です。",
  },
  {
    kind: "opinion",
    label: "意見書・決議",
    heading: "意見書と決議の議案",
    note: "市会が、国などに意見を伝えたり（意見書）、市会としての考えを示したり（決議）するための議案です。",
  },
  {
    kind: "split",
    label: "賛否が分かれた議案",
    heading: "賛否が分かれた議案",
    note: "本会議の採決で、賛成と反対の両方があった議案です。会派ごとの賛否の記録がある、2020年9月からの議案だけを数えています。",
    since: {
      year: 2020,
      note: "賛否の記録は、令和2年9月の本会議からです。",
    },
  },
];

export const findSearchKind = (
  value: string | undefined
): SearchKindInfo | undefined => SEARCH_KINDS.find((k) => k.kind === value);

/**
 * 議案の種類（1 つ）。絵を選ぶ種類（getBillKind）に無いものは、名前が「決議」で終われば
 * 意見書と同じ仲間、「条例」があれば条例。
 * どれでもなければ null
 */
export function kindOfBill(bill: {
  name: string;
  bill_number: string | null;
}): Exclude<SearchKind, "split"> | null {
  const kind = getBillKind(bill);
  if (kind) return kind;
  if (bill.name.endsWith("決議")) return "opinion";
  return bill.name.includes("条例") ? "ordinance" : null;
}

/** その種類に入るか。賛否が分かれたかは、賛否の記録から見る */
export function isOfKind(
  bill: { id: string; name: string; bill_number: string | null },
  kind: SearchKind,
  isSplit: (billId: string) => boolean
): boolean {
  return kind === "split" ? isSplit(bill.id) : kindOfBill(bill) === kind;
}
