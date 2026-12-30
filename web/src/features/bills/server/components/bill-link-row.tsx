import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillStatusBadge } from "../../client/components/bill-list/bill-status-badge";
import { getResultLabel } from "../../shared/utils/bill-result-label";
import type { BillHeadline } from "../repositories/bill-repository";

/** 一覧の 1 行（いつの回か・題名・結果）。押すと議案のページへ。role="list" の中に置く */
export function BillLinkRow({
  bill,
  meta,
  notes = [],
  withSummary = false,
}: {
  bill: BillHeadline;
  /** 題名の上に小さく出す、いつ・何番か */
  meta: string;
  /** 題名の下に添える事実 */
  notes?: readonly string[];
  /** 要約の一言も出すか */
  withSummary?: boolean;
}) {
  return (
    <div role="listitem" className="break-inside-avoid">
      <Link
        href={routes.billDetail(bill.id)}
        className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
      >
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="text-sm">
            <Phrased text={meta} />
          </span>
          <span data-difficulty-content className="font-bold leading-snug">
            <Phrased text={bill.title} />
          </span>
          {withSummary && bill.summary && (
            <span data-difficulty-content className="text-sm leading-relaxed">
              <Phrased text={bill.summary} />
            </span>
          )}
          <BillStatusBadge
            status={bill.status}
            resultLabel={getResultLabel(bill)}
          />
          {notes.map((note) => (
            <span key={note} className="text-sm">
              <Phrased text={note} />
            </span>
          ))}
        </span>
        <RowArrow />
      </Link>
    </div>
  );
}
