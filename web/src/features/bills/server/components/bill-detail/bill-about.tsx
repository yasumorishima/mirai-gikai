import {
  ChevronRight,
  Coins,
  FileText,
  Hammer,
  MessageSquare,
  Shapes,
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
import { getBillImage } from "../../../shared/utils/theme-photo";

const BUDGET_PLACE_LABEL = {
  spending: "予算",
  changes: "予算の変わり方",
  accounts: "ほかの会計",
  settlement: "決算",
} as const;

/**
 * 議案の正式な名前・テーマ・種類と、図や一覧への行き先。
 * 説明を先に読めるように、本文と「審議の進み具合」の下に置く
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
  const image = getBillImage(bill);
  return (
    <section>
      <h2 className="mb-4 text-[1.375rem] font-bold">
        <IconLabel icon={FileText}>正式な名前とテーマ</IconLabel>
      </h2>
      <div className="flex flex-col gap-3 rounded-lg border border-mirai-panel bg-white px-4 py-5 md:p-6">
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
        {(image?.kindImage || image?.themePhoto) && (
          // 中の Link が働くように p にしない（ふりがなが p の中身を書き換える）
          <div className="text-xs text-muted-foreground print:hidden">
            <span>
              {image.kindImage
                ? `上の小さな絵は、「${image.kindImage.label}」の議案を表す絵です。`
                : `上の小さな絵は、議案の内容とは関係のない、テーマ「${image.themePhoto?.theme}」のイメージの絵です。`}
            </span>
            <Link
              href={routes.photoCredits() as Route}
              className="underline underline-offset-2"
            >
              議案の絵について
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
