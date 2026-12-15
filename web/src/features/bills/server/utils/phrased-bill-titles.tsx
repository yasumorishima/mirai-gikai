import "server-only";

import type { ReactNode } from "react";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillWithContent } from "../../shared/types";
import { getCompactBillTitle } from "../../shared/utils/compact-bill-title";

/**
 * 小さいカードの題名を、文節の切れ目で折り返す形にして議案 ID ごとに返す。
 * 文節に分ける辞書をブラウザに送らないよう、サーバーで作ってブラウザ側の一覧に渡す。
 */
export function buildPhrasedBillTitles(
  bills: Pick<BillWithContent, "id" | "name" | "bill_content">[]
): Record<string, ReactNode> {
  return Object.fromEntries(
    bills.map((bill) => [
      bill.id,
      <Phrased key={bill.id} text={getCompactBillTitle(bill)} />,
    ])
  );
}
