import type { BillStatusEnum } from "../types";

/**
 * 議案名から、変えたり作ったりする条例の名前を取り出す（条例の議案でなければ null）。
 * 例「横浜市手数料条例の一部改正についての専決処分報告」→「横浜市手数料条例」。
 * 2 つの条例を並べた議案（「A条例及びB条例の一部改正」）は、初めの条例で数える。
 */
export function ordinanceNameOf(billName: string): string | null {
  // 数字の全角・半角の違い（「第314条の７」「第314条の7」）で別の条例にしない
  return rawOrdinanceNameOf(billName)?.normalize("NFKC") ?? null;
}

/** 議案名に書かれたままの条例の名前（全角・半角をそろえる前。DB を名前で探すときに使う） */
export function rawOrdinanceNameOf(billName: string): string | null {
  const m = billName
    .trim()
    .match(
      /^(.+?条例)(?=の(?:一部改正|全部改正|一部を改正|制定|廃止|特例)|等の|及び|並びに|$)/
    );
  return m ? m[1] : null;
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

/**
 * 同じ条例の、ほかの議案（いま見ている議案を除く）。新しい定例会から、同じ回は番号の順。
 * 名前の一部が同じだけの別の条例（「横浜市公園条例」と「横浜市都市公園条例」など）は入れない。
 */
export function buildOrdinanceHistory(
  current: { id: string; name: string },
  bills: readonly OrdinanceBill[],
  sessions: readonly { id: string; name: string; start_date: string }[]
): { ordinance: string; items: OrdinanceHistoryItem[] } | null {
  const ordinance = ordinanceNameOf(current.name);
  if (!ordinance) return null;
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const startOf = (b: OrdinanceBill) =>
    (b.council_session_id && byId.get(b.council_session_id)?.start_date) || "";
  const items = bills
    .filter((b) => b.id !== current.id && ordinanceNameOf(b.name) === ordinance)
    .sort(
      (a, b) =>
        startOf(b).localeCompare(startOf(a)) ||
        (a.bill_number ?? "").localeCompare(b.bill_number ?? "", "ja", {
          numeric: true,
        })
    )
    .map((b) => ({
      ...b,
      sessionName:
        (b.council_session_id && byId.get(b.council_session_id)?.name) || null,
    }));
  return items.length > 0 ? { ordinance, items } : null;
}
