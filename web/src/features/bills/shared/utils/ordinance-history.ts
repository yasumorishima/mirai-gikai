import type { BillStatusEnum } from "../types";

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

/** 同じ定例会の中では、議案を先に、報告（市報など）をあとに */
const isReport = (b: OrdinanceBill) => /報/.test(b.bill_number ?? "");

/**
 * 同じ条例の、ほかの議案（いま見ている議案を除く）。新しい定例会から、同じ回は議案・報告・番号の順。
 * 名前の一部が同じだけの別の条例（「横浜市公園条例」と「横浜市都市公園条例」など）は入れない。
 * いま見ている議案が 2 つの条例を変えるときは、どちらかの条例の議案を並べる。
 */
export function buildOrdinanceHistory(
  current: { id: string; name: string; bill_number: string | null },
  bills: readonly OrdinanceBill[],
  sessions: readonly { id: string; name: string; start_date: string }[]
): { ordinances: string[]; items: OrdinanceHistoryItem[] } | null {
  const ordinances = ordinanceNamesOf(current);
  if (ordinances.length === 0) return null;
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const startOf = (b: OrdinanceBill) =>
    (b.council_session_id && byId.get(b.council_session_id)?.start_date) || "";
  const items = bills
    .filter(
      (b) =>
        b.id !== current.id &&
        ordinanceNamesOf(b).some((o) => ordinances.includes(o))
    )
    .sort(
      (a, b) =>
        startOf(b).localeCompare(startOf(a)) ||
        Number(isReport(a)) - Number(isReport(b)) ||
        (a.bill_number ?? "").localeCompare(b.bill_number ?? "", "ja", {
          numeric: true,
        })
    )
    .map((b) => ({
      ...b,
      sessionName:
        (b.council_session_id && byId.get(b.council_session_id)?.name) || null,
    }));
  return items.length > 0 ? { ordinances, items } : null;
}
