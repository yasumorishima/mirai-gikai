import "server-only";

import { Phrased } from "@/lib/phrase/phrased";
import { CompactBillCard } from "../../client/components/bill-list/compact-bill-card";
import type { BillWithContent } from "../../shared/types";
import { getCompactBillTitle } from "../../shared/utils/compact-bill-title";

/** サーバーで描く所の小さいカード（題名と場所を文節の切れ目で折り返す） */
export function PhrasedCompactBillCard({
  bill,
  place,
  className,
}: {
  bill: BillWithContent;
  place?: string;
  className?: string;
}) {
  return (
    <CompactBillCard
      bill={bill}
      className={className}
      place={place ? <Phrased text={place} /> : undefined}
      title={<Phrased text={getCompactBillTitle(bill)} />}
    />
  );
}
