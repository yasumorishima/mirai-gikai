import { compareJaNumeric } from "@/lib/utils/compare-ja";
import type { BillStatusEnum } from "../types";
import { NO_ORDINANCE_SOURCE, type OrdinanceSource } from "./ordinance-source";

const PETITION = /^(令和(\d+|元)年度)?(請願|陳情)/;

/**
 * 議案名に書かれたままの条例の名前（全角・半角をそろえる前。そろえるのは ordinanceNamesOf）。
 * 「A条例及びB条例の一部改正」は A と B。条例の名前の中にも「及び」があるので、分けるのは「条例及び」「条例並びに」の所だけ。
 * 「横浜市市税条例等の一部改正」は、名前に出てこないほかの条例も変えているが、名前から分からないので初めの条例だけ。
 */
export function rawOrdinanceNamesOf(billName: string): string[] {
  const names: string[] = [];
  let rest = billName.trim();
  for (;;) {
    const m = rest.match(
      /^(.+?条例)(?=の(?:一部改正|全部改正|一部を改正|制定|廃止|特例)|等の|及び|並びに|$)/
    );
    if (!m) break;
    names.push(m[1]);
    const next = rest.slice(m[1].length).match(/^(?:及び|並びに)(.+)$/);
    if (!next) break;
    rest = next[1];
  }
  return names;
}

/**
 * 議案名から、変えたり作ったり廃止したりする条例の名前を取り出す（条例の議案でなければ空）。
 * 例「横浜市手数料条例の一部改正についての専決処分報告」→「横浜市手数料条例」。
 * 数字の全角・半角の違い（「第314条の７」「第314条の7」）で別の条例にしないよう、NFKC でそろえる。
 * 請願・陳情（「〜条例の制定について」など）は市会が条例を変える議案ではないので入れない。
 */
export function ordinanceNamesOf(bill: {
  name: string;
  bill_number: string | null;
}): string[] {
  if (PETITION.test(bill.bill_number ?? "")) return [];
  return [
    ...new Set(rawOrdinanceNamesOf(bill.name).map((n) => n.normalize("NFKC"))),
  ];
}

export type OrdinanceAction =
  | "つくる"
  | "特例をつくる"
  | "全部を作り直す"
  | "なくす"
  | "変える";

export type BillOrdinance = {
  /** 議案が出たときの名前 */
  name: string;
  /** いまの名前（変わっていなければ name と同じ） */
  nameNow: string;
  action: OrdinanceAction;
  /** この議案で名前も変わるときの、新しい名前 */
  newName?: string;
  /** 議案の名前に、この条例の名前が出ているか（出ていなければ、いっしょに変わるもの） */
  named: boolean;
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

/** いくつもの条例を変えるためだけの条例。変わる条例が分かっていれば、この名前は出さない */
const ONLY_TO_CHANGE = /条例の整備(?:等)?に関する条例$/;

/** 議案がつくる・変える・なくす条例。名前に出ている条例が先で、あとは PDF に書かれた順 */
export function ordinancesOfBill(
  bill: { id: string; name: string; bill_number: string | null },
  source: OrdinanceSource = NO_ORDINANCE_SOURCE
): BillOrdinance[] {
  const changes = source.changesOf(bill.id);
  const names = ordinanceNamesOf(bill).filter(
    (name) => changes.length === 0 || !ONLY_TO_CHANGE.test(name)
  );
  return [
    ...names.map((name) => ({
      name,
      action: ordinanceActionOf(bill.name),
      newName: changes.find((change) => change.name === name)?.newName,
      named: true,
    })),
    ...changes
      .filter(({ name }) => !names.includes(name))
      .map((change) => ({ ...change, named: false })),
  ].map((ordinance) => ({
    ...ordinance,
    nameNow: source.nameNow(ordinance.name),
  }));
}

export type OrdinanceBill = {
  id: string;
  name: string;
  bill_number: string | null;
  status: BillStatusEnum;
  status_note: string | null;
  council_session_id: string | null;
  /** サイトに議案のページがあるか（要約ができて公開している） */
  published: boolean;
};

export type OrdinanceHistoryItem = OrdinanceBill & {
  /** 定例会の名前（分からなければ null） */
  sessionName: string | null;
};

/** 議案の名前に出ている条例の、いまの名前 */
export const namedOrdinances = (
  bill: { id: string; name: string; bill_number: string | null },
  source: OrdinanceSource
): string[] => [
  ...new Set(
    ordinancesOfBill(bill, source).flatMap((o) => (o.named ? [o.nameNow] : []))
  ),
];

/** 同じ定例会の中では、議案を先に、報告（市報など）をあとに */
const isReport = (b: OrdinanceBill) => /報/.test(b.bill_number ?? "");

/**
 * 同じ条例の、ほかの議案（いま見ている議案を除く）。新しい定例会から、同じ回は議案・報告・番号の順。
 * 名前の一部が同じだけの別の条例（「横浜市公園条例」と「横浜市都市公園条例」など）は入れない。
 * いま見ている議案が 2 つの条例を変えるときは、どちらかの条例の議案を並べる（名前に出ていない条例の分は、数が多くなるので並べない）。
 */
export function buildOrdinanceHistory(
  current: { id: string; name: string; bill_number: string | null },
  bills: readonly OrdinanceBill[],
  sessions: readonly { id: string; name: string; start_date: string }[],
  source: OrdinanceSource = NO_ORDINANCE_SOURCE
): { ordinances: string[]; items: OrdinanceHistoryItem[] } | null {
  const ordinances = namedOrdinances(current, source);
  if (ordinances.length === 0) return null;
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const startOf = (b: OrdinanceBill) =>
    (b.council_session_id && byId.get(b.council_session_id)?.start_date) || "";
  const items = bills
    .filter(
      (b) =>
        b.id !== current.id &&
        ordinancesOfBill(b, source).some((o) => ordinances.includes(o.nameNow))
    )
    .sort(
      (a, b) =>
        startOf(b).localeCompare(startOf(a)) ||
        Number(isReport(a)) - Number(isReport(b)) ||
        compareJaNumeric(a.bill_number ?? "", b.bill_number ?? "")
    )
    .map((b) => ({
      ...b,
      sessionName:
        (b.council_session_id && byId.get(b.council_session_id)?.name) || null,
    }));
  return items.length > 0 ? { ordinances, items } : null;
}
