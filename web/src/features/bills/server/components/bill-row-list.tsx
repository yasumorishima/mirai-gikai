import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillStatusBadge } from "../../client/components/bill-list/bill-status-badge";
import { BillTag } from "../../client/components/bill-list/bill-tag";
import { OppositionNote } from "../../client/components/bill-list/opposition-note";
import type { BillWithContent } from "../../shared/types";
import { billCardKey } from "../../shared/utils/bill-card-key";
import { getResultLabel } from "../../shared/utils/bill-result-label";
import { getCompactBillTitle } from "../../shared/utils/compact-bill-title";

/**
 * 議案を 1 つの箱の中の行で並べる（トップ）。
 * 開いてすぐの画面に何件も入るように、絵と提出日は出さず、題・結果・テーマだけにする
 */
export function BillRowList({ bills }: { bills: BillWithContent[] }) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div
      role="list"
      data-difficulty-content
      className="rounded-2xl border border-mirai-press-border bg-mirai-press"
    >
      {bills.map((bill, i) => (
        <div
          role="listitem"
          key={billCardKey(bill)}
          className={i > 0 ? "border-t border-mirai-border" : ""}
        >
          <Link
            href={routes.billDetail(bill.id) as Route}
            // 角の行は、箱の丸みに合わせる
            className={`flex items-center gap-3 py-3 pr-3 pl-4 transition-colors hover:bg-mirai-press-hover ${
              i === 0 ? "rounded-t-2xl" : ""
            } ${i === bills.length - 1 ? "rounded-b-2xl" : ""}`}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <h3 className="text-base font-bold leading-normal text-black">
                <Phrased text={getCompactBillTitle(bill)} />
              </h3>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <BillStatusBadge
                  status={bill.status}
                  resultLabel={getResultLabel(bill)}
                />
                {bill.tags.map((tag) => (
                  <BillTag key={tag.id} tag={tag} />
                ))}
              </div>
              <OppositionNote note={bill.opposition_note} />
            </div>
            <ChevronRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        </div>
      ))}
    </div>
  );
}
