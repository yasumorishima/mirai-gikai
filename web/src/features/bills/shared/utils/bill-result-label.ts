import type { BillStatusEnum } from "../types";

/** 委員会の審査や本会議の採決をせずに終わった結果の言葉（進み具合の図でも使う） */
export const WITHDRAWN_LABEL = "撤回";
export const DROPPED_LABEL = "取り下げ";

/** 諮問に市会が「異議のない旨答申」と答えたときの言葉（諮問は可決・否決を決めるものではない） */
export const NO_OBJECTION_LABEL = "異議なしと答申";
/** 市のページの表記（取り込みが status_note にそのまま残す） */
export const NO_OBJECTION_RESULT = "異議のない旨答申";

/** 人事の議案の結果の言葉（進み具合の図でも使う） */
export const CONSENT_LABEL = "同意";

/** 市会が認めたという結果のうち、「可決」とは言わないもの（決算・人事・専決処分など）。市のページの表記のまま出す */
const CONSENT_RESULTS = ["認定", CONSENT_LABEL, "承認", "追認"];

/**
 * 結果の段に出す言葉を、実際の結果に合わせる。
 * 列挙型（bills.status）に「撤回」「不採択」が無いので、どれも rejected（「否決」）になっている。
 * 取り込みは撤回・取り下げの原文を status_note に残しているので、それを見て言い換える。
 * 請願・陳情は「不採択」と言う。
 * 諮問への答申と、決算の認定・人事の同意・専決処分の承認なども列挙型に無く
 * approved（「可決」）になっているので、同じく status_note を見る。
 * ほかの結果は null（今までどおりの言葉）。
 */
export function getResultLabel(bill: {
  status: BillStatusEnum;
  status_note: string | null;
  bill_number: string | null;
}): string | null {
  // status_note は「／」区切り（継続した会期の分・修正の動議の結果も入る）。
  // 修正の動議の結果は議案そのものの結果ではないので見ない
  const notes = (bill.status_note ?? "")
    .split("／")
    .filter((part) => !part.startsWith("修正の動議"));
  if (bill.status === "approved") {
    if (notes.includes(NO_OBJECTION_RESULT)) return NO_OBJECTION_LABEL;
    // 「附帯意見を付し認定」のような形もあるので、終わりの言葉で見る
    return (
      CONSENT_RESULTS.find((result) =>
        notes.some((part) => part.endsWith(result))
      ) ?? null
    );
  }
  if (bill.status !== "rejected") return null;
  if (notes.some((part) => part.includes("撤回"))) return WITHDRAWN_LABEL;
  if (notes.some((part) => /取り下げ|取下げ/.test(part))) return DROPPED_LABEL;
  if (/^(令和(\d+|元)年度)?(請願|陳情)/.test(bill.bill_number ?? "")) {
    return "不採択";
  }
  return null;
}
