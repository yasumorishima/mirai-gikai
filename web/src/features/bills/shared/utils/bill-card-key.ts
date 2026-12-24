import type { BillWithContent } from "../types";

/**
 * 議案カードの並びで、いちばん外側の要素（リンクや li）に付ける key。
 *
 * ふりがなは外側の要素の中身を丸ごと書き換えるので、そのあと React が中の文字を
 * 変えようとすると、前の文のまま残るか、ページごと落ちる。「詳しく」の切り替えで
 * 題名か要約が変わったら、外側から作り直す。カードの中でほかに変わる文
 * （会派の賛否の一行・場所など）も、内側の要素ではなくこの key に足す。
 */
export function billCardKey(
  bill: Pick<BillWithContent, "id" | "bill_content">
): string {
  return [
    bill.id,
    bill.bill_content?.title ?? "",
    bill.bill_content?.summary ?? "",
  ].join("\n");
}
