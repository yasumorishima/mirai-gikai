import {
  ChevronRight,
  Clock,
  Coins,
  Hammer,
  MessageSquare,
  Shapes,
} from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { buildSessionBreadcrumb } from "@/features/council-sessions/shared/utils/session-breadcrumb";
import { getInterviewLPLink } from "@/features/interview-config/shared/utils/interview-links";
import { getBudgetPlace } from "@/features/money/server/loaders/get-budgets";
import { fiscalYearName } from "@/features/money/shared/utils/budget-view";
import { SaveBillButton } from "@/features/saved-bills/client/components/save-bill-button";
import { getContractOfBill } from "@/features/works/server/loaders/get-works";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { formatDateJa } from "@/lib/utils/date";
import { BillDetailShareButton } from "../../../client/components/bill-detail/bill-detail-share-button";
import { ReadAloudButton } from "../../../client/components/bill-detail/read-aloud-button";
import { BillStatusBadge } from "../../../client/components/bill-list/bill-status-badge";
import { BillTag } from "../../../client/components/bill-list/bill-tag";
import { getBillShareData } from "../../../client/utils/share";
import type { BillWithContent } from "../../../shared/types";
import type { BillStart } from "../../../shared/types/bill-start";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import { BILL_TOP_ID } from "../../../shared/utils/bill-sections";
import { readingMinutes } from "../../../shared/utils/reading-minutes";
import { findSearchKind, kindOfBill } from "../../../shared/utils/search-kinds";
import { getBillImage } from "../../../shared/utils/theme-photo";
import { BillStartDates } from "./bill-start-dates";
import { BillWards } from "./bill-wards";

const BUDGET_PLACE_LABEL = {
  spending: "予算",
  changes: "予算の変わり方",
  accounts: "ほかの会計",
  settlement: "決算",
} as const;

interface BillDetailHeaderProps {
  bill: BillWithContent;
  /** 議案が出た定例会（パンくずに出す）。分からなければ null */
  session?: CouncilSession | null;
  hasInterviewConfig?: boolean;
  opinionCount?: number;
  starts?: BillStart[];
  /** 場所のある区（要約に書かれたものだけ） */
  wards?: readonly string[];
  /** 今の詳しさ。変わる文の所を、切り替えたときに作り直すための key */
  difficulty: DifficultyLevelEnum;
}

export async function BillDetailHeader({
  bill,
  session = null,
  hasInterviewConfig,
  opinionCount,
  starts = [],
  wards = [],
  difficulty,
}: BillDetailHeaderProps) {
  const displayTitle = bill.bill_content?.title;
  const displaySummary = bill.bill_content?.summary;
  const minutes = readingMinutes(bill.bill_content?.content);
  const budgetPlace = getBudgetPlace(bill.id);
  const contract = getContractOfBill(bill.id);
  const kind = findSearchKind(kindOfBill(bill) ?? undefined);
  // 議案の写真が無ければ種別の絵、それも無ければテーマの絵
  const image = getBillImage(bill);
  const isPhoto = image != null && !image.kindImage && !image.themePhoto;

  const { shareUrl, shareMessage, thumbnailUrl } = await getBillShareData(bill);

  return (
    <div className="mb-8 bg-white rounded-b-4xl">
      {image ? (
        <figure>
          {/* 種別・テーマの絵は目印なので低くし、題名が早く見えるようにする。
              スマホでは上に固定したヘッダーが重なるので、その分を空けて絵の全体を見せる */}
          <div
            className={
              isPhoto
                ? "relative w-full h-72 md:h-80 print:h-40"
                : "mirai-line-art bg-mirai-picture pt-36 md:pt-0 print:pt-0"
            }
          >
            <div
              className={
                isPhoto ? "contents" : "relative w-full h-28 md:h-52 print:h-40"
              }
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                className={
                  isPhoto ? "object-cover dark:brightness-75" : "object-contain"
                }
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                priority
              />
            </div>
          </div>
          {(image.kindImage || image.themePhoto) && (
            <figcaption className="px-4 sm:px-6 lg:px-8 pt-2 text-xs text-muted-foreground">
              {image.kindImage
                ? `「${image.kindImage.label}」の議案を表す絵です。`
                : `議案の内容とは関係のない、テーマ「${image.themePhoto?.theme}」のイメージの絵です。`}
              <Link
                href={routes.photoCredits() as Route}
                className="underline underline-offset-2"
              >
                議案の絵について
              </Link>
            </figcaption>
          )}
        </figure>
      ) : (
        <div className="w-full h-32 md:h-20 bg-white-100 print:h-0" />
      )}

      <Breadcrumb
        items={buildSessionBreadcrumb(session, "bill")}
        currentName={displayTitle ?? bill.name}
        className="px-4 sm:px-6 lg:px-8 pt-6 print:hidden"
      />

      <div
        id={BILL_TOP_ID}
        key={`title-${difficulty}`}
        data-difficulty-content
        className="px-4 sm:px-6 lg:px-8 pt-4 mb-3"
      >
        {displayTitle && (
          <h1 data-read-aloud className="text-2xl font-bold mb-3">
            <Phrased text={displayTitle} />
          </h1>
        )}
        <div className="flex flex-row gap-4">
          <BillStatusBadge
            status={bill.status}
            resultLabel={getResultLabel(bill)}
            className="w-fit"
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted-foreground">
            {bill.published_at && (
              <time>{formatDateJa(bill.published_at)} 提出</time>
            )}
            {minutes && (
              <span className="inline-flex items-center gap-1 print:hidden">
                <Clock className="size-3.5 shrink-0" aria-hidden />
                <span>約{minutes}分で読めます</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 始まる日と区は難易度で変わらないので、切り替えの対象（data-difficulty-content）の外に置く */}
      <div className="px-4 sm:px-6 lg:px-8 mb-3 flex flex-col gap-3 empty:hidden">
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
        <BillStartDates starts={starts} status={bill.status} />
        <BillWards wards={wards} />
      </div>

      <div
        key={`summary-${difficulty}`}
        data-difficulty-content
        className="px-4 sm:px-6 lg:px-8 pb-8"
      >
        {displaySummary && (
          <p data-read-aloud className="mb-4 leading-relaxed">
            <Phrased text={displaySummary} />
          </p>
        )}

        {/* タグ表示 */}
        <div className="mb-4 flex flex-wrap gap-3 empty:hidden">
          {bill.tags?.map((tag) => (
            <BillTag key={tag.id} tag={tag} linked />
          ))}
          {kind && (
            <Link
              href={routes.searchByKind(kind.kind) as Route}
              className={`inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-medium ${PRESS_CLASS}`}
            >
              <Shapes className="size-4 shrink-0" aria-hidden />
              <span>{kind.heading}</span>
              <ChevronRight className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
        </div>

        <p className="text-sm text-muted-foreground font-medium mb-4">
          <Phrased text={bill.name} />
        </p>
        {opinionCount != null && opinionCount > 0 && (
          <Link
            href={routes.billOpinions(bill.id) as Route}
            className="flex items-center gap-1 mb-4 text-primary-accent hover:opacity-80"
          >
            <MessageSquare className="size-4 relative top-[1px]" />
            <span className="text-[0.875rem] font-bold leading-[0.875rem] tracking-[0.14px]">
              {opinionCount}
              件のご意見
            </span>
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {hasInterviewConfig && (
            <Button
              variant="default"
              size="sm"
              asChild
              className="bg-mirai-light-gradient text-[0.8125rem] font-bold text-gray-800 gap-1.5 py-1 px-3"
            >
              <Link href={getInterviewLPLink(bill.id) as Route}>
                <Image
                  src="/icons/interview-cooperation.svg"
                  alt=""
                  width={23}
                  height={23}
                />
                AIインタビューに協力する
              </Link>
            </Button>
          )}
          <BillDetailShareButton
            shareMessage={shareMessage}
            shareUrl={shareUrl}
            thumbnailUrl={thumbnailUrl}
          />
          <ReadAloudButton />
          <SaveBillButton
            bill={{
              id: bill.id,
              title: displayTitle ?? bill.name,
              session: session?.name ?? "",
            }}
          />
        </div>
      </div>
    </div>
  );
}
