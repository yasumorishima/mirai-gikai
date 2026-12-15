import "server-only";

import { Phrased } from "@/lib/phrase/phrased";
import { CompactBillCard } from "../../client/components/bill-list/compact-bill-card";
import type { BillWithContent } from "../../shared/types";
import { getCompactBillTitle } from "../../shared/utils/compact-bill-title";

/** サーバーで描く所の小さいカード（題名を文節の切れ目で折り返す） */
export function PhrasedCompactBillCard({ bill }: { bill: BillWithContent }) {
  return (
    <CompactBillCard
      bill={bill}
      title={<Phrased text={getCompactBillTitle(bill)} />}
    />
  );
}
