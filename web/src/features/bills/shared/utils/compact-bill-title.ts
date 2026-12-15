import type { BillWithContent } from "../types";

/** 小さいカードに出す題名（要約の題名が無ければ議案の名前） */
export function getCompactBillTitle(
  bill: Pick<BillWithContent, "name" | "bill_content">
): string {
  return bill.bill_content?.title || bill.name;
}
