import { ArrowDown, CalendarRange, Clock } from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import Link from "@/components/link";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { buildSessionBreadcrumb } from "@/features/council-sessions/shared/utils/session-breadcrumb";
import { getInterviewLPLink } from "@/features/interview-config/shared/utils/interview-links";
import { SaveBillButton } from "@/features/saved-bills/client/components/save-bill-button";
import { Phrased } from "@/lib/phrase/phrased";
import { formatDateJa } from "@/lib/utils/date";
import { BillDetailShareButton } from "../../../client/components/bill-detail/bill-detail-share-button";
import { ReadAloudButton } from "../../../client/components/bill-detail/read-aloud-button";
import { BillStatusBadge } from "../../../client/components/bill-list/bill-status-badge";
import { getBillShareData } from "../../../client/utils/share";
import type { BillWithContent } from "../../../shared/types";
import type { BillStart } from "../../../shared/types/bill-start";
import { billNoun } from "../../../shared/utils/bill-noun";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import { BILL_TOP_ID } from "../../../shared/utils/bill-sections";
import { readingMinutes } from "../../../shared/utils/reading-minutes";
import {
  dropResultSentence,
  startPhrase,
} from "../../../shared/utils/split-bill-content";
import {
  getBillImage,
  getBillImageLabel,
} from "../../../shared/utils/theme-photo";
import { BillStartDates } from "./bill-start-dates";
import { BillWards } from "./bill-wards";

interface BillDetailHeaderProps {
  bill: BillWithContent;
  /** 議案が出た定例会（パンくずに出す）。分からなければ null */
  session?: CouncilSession | null;
  hasInterviewConfig?: boolean;
  starts?: BillStart[];
  /** 場所のある区（要約に書かれたものだけ） */
  wards?: readonly string[];
  /** いつ・どう決まったかの一行（decisionLine）。賛否の記録が無ければ null */
  decision?: string | null;
  /** 市の施設をまかせる議案の、まかせる期間 */
  period?: { from: string; until: string } | null;
  /** 今の詳しさ。変わる文の所を、切り替えたときに作り直すための key */
  difficulty: DifficultyLevelEnum;
}

export async function BillDetailHeader({
  bill,
  session = null,
  hasInterviewConfig,
  starts = [],
  wards = [],
  decision = null,
  period = null,
  difficulty,
}: BillDetailHeaderProps) {
  const displayTitle = bill.bill_content?.title;
  const resultLabel = getResultLabel(bill);
  const displaySummary =
    bill.bill_content?.summary &&
    dropResultSentence(
      bill.bill_content.summary,
      resultLabel ?? (bill.status === "adopted" ? "採択" : null)
    );
  // 始まる日の無い議案は、「公布された日から」のような始まり方だけを出す
  const start =
    starts.length === 0 && bill.status === "approved"
      ? startPhrase(bill.bill_content?.content ?? "")
      : null;
  const minutes = readingMinutes(bill.bill_content?.content);
  // 議案の写真が無ければ種別の絵、それも無ければテーマの絵
  const image = getBillImage(bill);
  const isPhoto = image != null && !image.kindImage && !image.themePhoto;

  const { shareUrl, shareMessage, thumbnailUrl } = await getBillShareData(bill);

  return (
    <div className="mb-8 bg-white rounded-b-4xl">
      {image && isPhoto ? (
        <div className="relative w-full h-72 md:h-80 print:h-40">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            className="object-cover dark:brightness-75"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority
          />
        </div>
      ) : (
        // スマホでは上に固定したヘッダーが重なるので、その分を空ける
        <div className="h-32 big-text:max-md:h-36 md:h-0 print:h-0" />
      )}

      <Breadcrumb
        items={buildSessionBreadcrumb(
          session,
          "bill",
          billNoun(bill.bill_number)
        )}
        currentName={displayTitle ?? bill.name}
        className="px-4 sm:px-6 lg:px-8 pt-2 md:pt-6 print:hidden"
      />

      <div
        id={BILL_TOP_ID}
        key={`title-${difficulty}`}
        data-difficulty-content
        className="px-4 sm:px-6 lg:px-8 pt-2 mb-3"
      >
        {displayTitle && (
          <h1 data-read-aloud className="text-2xl font-bold mb-3">
            <Phrased text={displayTitle} />
          </h1>
        )}
        {/* 絵は目印なので小さくして右に置き、題名と説明が早く見えるようにする */}
        <div className="flex items-center justify-between gap-4 big-text:flex-wrap">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <BillStatusBadge
              status={bill.status}
              resultLabel={resultLabel}
              className="w-fit text-sm"
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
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
          {image && !isPhoto && (
            <div className="flex shrink-0 flex-col items-center gap-1">
              <div className="mirai-line-art relative h-16 w-24 overflow-hidden rounded-lg bg-mirai-picture">
                <Image
                  src={image.src}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="96px"
                />
              </div>
              {/* 「イメージ」だけが単語で読まれても意味が分からないので、読み上げでは飛ばす */}
              <span
                aria-hidden={image.themePhoto != null || undefined}
                className="text-[0.625rem] leading-none text-muted-foreground"
              >
                {getBillImageLabel(image)}
              </span>
            </div>
          )}
        </div>
      </div>

      {displaySummary && (
        <div
          key={`summary-${difficulty}`}
          data-difficulty-content
          className="px-4 sm:px-6 lg:px-8 mb-4"
        >
          <p data-read-aloud className="leading-relaxed">
            <Phrased text={displaySummary} />
          </p>
        </div>
      )}

      {/* 始まる日と区は難易度で変わらないので、切り替えの対象（data-difficulty-content）の外に置く */}
      <div className="px-4 sm:px-6 lg:px-8 mb-4 flex flex-col gap-3 empty:hidden">
        {decision && (
          <div className="flex print:hidden">
            <a
              href="#bill-votes"
              className="flex min-h-11 items-center gap-2 text-sm font-bold text-primary-accent underline underline-offset-4"
            >
              <span>
                <Phrased text={decision} />
              </span>
              <ArrowDown className="size-4 shrink-0" aria-hidden />
            </a>
          </div>
        )}
        {period && (
          <TopFact label="まかせる期間">
            {`${formatDateJa(period.from)}から${formatDateJa(period.until)}まで`}
          </TopFact>
        )}
        {start && (
          <div key={`start-${difficulty}`} data-difficulty-content>
            <TopFact label="いつから">{start}</TopFact>
          </div>
        )}
        <BillStartDates starts={starts} status={bill.status} />
        <BillWards wards={wards} />
      </div>

      <div className="px-4 sm:px-6 lg:px-8 pb-6">
        {/* 3 つを 1 段に並べる。ごく狭い画面や、字を大きくしていて入らないときは折り返す */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(6.25rem,1fr))] items-start gap-2 print:hidden">
          <BillDetailShareButton
            shareMessage={shareMessage}
            shareUrl={shareUrl}
            thumbnailUrl={thumbnailUrl}
          />
          <ReadAloudButton />
          <SaveBillButton
            compact
            bill={{
              id: bill.id,
              title: displayTitle ?? bill.name,
              session: session?.name ?? "",
            }}
          />
        </div>
        {hasInterviewConfig && (
          <div className="mt-2">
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
          </div>
        )}
      </div>
    </div>
  );
}

/** 題と要約の下に出す、短い事実 */
function TopFact({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex gap-2 text-sm">
      <CalendarRange
        className="size-5 shrink-0 text-primary-accent"
        aria-hidden
      />
      <div>
        <p className="font-bold">{label}</p>
        <p className="mt-1">
          <Phrased text={children} />
        </p>
      </div>
    </div>
  );
}
