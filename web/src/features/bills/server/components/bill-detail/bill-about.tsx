import {
  ChevronRight,
  Coins,
  Hammer,
  MessageSquare,
  Shapes,
  Tag,
} from "lucide-react";
import type { Route } from "next";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { getBudgetPlace } from "@/features/money/server/loaders/get-budgets";
import { fiscalYearName } from "@/features/money/shared/utils/budget-view";
import { getContractOfBill } from "@/features/works/server/loaders/get-works";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillTag } from "../../../client/components/bill-list/bill-tag";
import type { BillWithContent } from "../../../shared/types";
import { findSearchKind, kindOfBill } from "../../../shared/utils/search-kinds";

const BUDGET_PLACE_LABEL = {
  spending: "予算",
  changes: "予算の変わり方",
  accounts: "ほかの会計",
  settlement: "決算",
} as const;

/**
 * 議案の正式な名前・テーマ・種類と、図や一覧への行き先。
 * 「もっと知る」の箱の、いちばん上の行
 */
export function BillAbout({
  bill,
  opinionCount,
}: {
  bill: BillWithContent;
  opinionCount?: number;
}) {
  const budgetPlace = getBudgetPlace(bill.id);
  const contract = getContractOfBill(bill.id);
  const kind = findSearchKind(kindOfBill(bill) ?? undefined);
  return (
    <section className="p-4">
      <h3 className="mb-1 text-lg font-bold">
        <IconLabel icon={Tag}>
          <Phrased text="正式な名前とテーマ" />
        </IconLabel>
      </h3>
      <div className="flex flex-col gap-3">
        <p className="text-base">
          <Phrased text={bill.name} />
        </p>
        <div className="flex flex-wrap gap-2 empty:hidden">
          {bill.tags?.map((tag) => (
            <BillTag key={tag.id} tag={tag} linked />
          ))}
          {kind && (
            <Link
              href={routes.searchByKind(kind.kind) as Route}
              className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-full px-4 text-sm font-medium big-text:rounded-2xl big-text:px-3 big-text:[overflow-wrap:anywhere] ${PRESS_CLASS}`}
            >
              <Shapes className="size-4 shrink-0" aria-hidden />
              <span>{kind.heading}</span>
              <ChevronRight className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
        </div>

        {budgetPlace && (
          <Link
            href={routes.moneyPart(budgetPlace.fiscalYear, budgetPlace.part)}
            className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
          >
            <IconLabel icon={Coins}>
              <Phrased
                text={`${fiscalYearName(budgetPlace.fiscalYear)}の${BUDGET_PLACE_LABEL[budgetPlace.part]}を図で見る`}
              />
            </IconLabel>
            <ChevronRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        )}
        {contract && (
          <Link
            href={routes.workOfBill(contract.billId)}
            className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
          >
            <IconLabel icon={Hammer}>
              <Phrased text="市の工事の一覧で見る" />
            </IconLabel>
            <ChevronRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        )}
        {opinionCount != null && opinionCount > 0 && (
          <Link
            href={routes.billOpinions(bill.id) as Route}
            className="flex items-center gap-1 text-primary-accent hover:opacity-80"
          >
            <MessageSquare className="size-4 relative top-[1px]" />
            <span className="text-[0.875rem] font-bold leading-[0.875rem] tracking-[0.14px]">
              {opinionCount}
              件のご意見
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}
