import { ExternalLink } from "lucide-react";
import { JumpBackLink } from "@/components/jump-back-link";
import { SideRail } from "@/components/layouts/side-rail";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import {
  getBillVotes,
  hiddenFactionNote,
} from "@/features/bills/server/loaders/get-bill-votes";
import { buildPhrasedBillTitles } from "@/features/bills/server/utils/phrased-bill-titles";
import type {
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { BillListWithStatusFilter } from "../../client/components/bill-list-with-status-filter";
import { SessionYearNav } from "../../client/components/session-year-nav";
import type { CouncilSession } from "../../shared/types";
import { buildFactionSides } from "../../shared/utils/faction-sides";
import { buildSessionBreadcrumb } from "../../shared/utils/session-breadcrumb";
import {
  describeSession,
  sessionStatus,
  todayInJapan,
} from "../../shared/utils/session-period";
import { buildSessionPicks } from "../../shared/utils/session-pick";
import { getSessionResult } from "../loaders/get-session-results";
import { AboutCouncilSessions } from "./about-council-sessions";
import { SessionFactionSides } from "./session-faction-sides";
import { SessionResultsSummary } from "./session-results-summary";

type Props = {
  session: CouncilSession;
  allSessions: CouncilSession[];
  bills: BillWithContent[];
  comingSoonBills?: ComingSoonBill[];
  /** その回の議案の数（要約前も含む）。読めなければ null */
  totalBillCount?: number | null;
  /** テーマのボタンの並び（tag id の順） */
  tagOrder?: string[];
};

export function CouncilSessionBillList({
  session,
  allSessions,
  bills,
  comingSoonBills = [],
  totalBillCount = null,
  tagOrder = [],
}: Props) {
  // 要約は新しい定例会から順に足しているので、まだ載せていない議案がある回がある
  const unsummarized =
    totalBillCount != null ? Math.max(0, totalBillCount - bills.length) : 0;
  const today = todayInJapan();
  const sessionDescription = describeSession(
    session.start_date,
    session.end_date,
    today
  );
  // 終わった回だけ、結果ごとの議案の数を出す
  const status = sessionStatus(session.start_date, session.end_date, today);
  const isOpen = status === "open";
  const results = status === "closed" ? getSessionResult(session.slug) : null;
  const factions = results
    ? buildFactionSides(results.results, getBillVotes)
    : [];
  const listedIds = new Set([...bills, ...comingSoonBills].map((b) => b.id));

  return (
    <div className="flex flex-col gap-8">
      {/* 見出し（英語の飾り文字はやめ、日本語だけにする） */}
      <div className="flex flex-col gap-1">
        <Breadcrumb
          items={buildSessionBreadcrumb(session, "session")}
          className="mb-3 print:hidden"
        />
        <h1 className="text-[1.375rem] font-bold text-black leading-[1.48]">
          <Phrased text={`${withWesternYear(session.name)}の議案`} />
          <span className="ml-3 whitespace-nowrap">
            {unsummarized > 0 ? totalBillCount : bills.length}件
          </span>
        </h1>
        <p className="text-sm font-medium text-mirai-text">
          <Phrased text={sessionDescription} />
        </p>
        {unsummarized > 0 && (
          <p className="mt-2 text-base text-mirai-text">
            <Phrased
              text={
                bills.length === 0
                  ? isOpen
                    ? "いま要約を作っています。できたものから順に載せます。"
                    : "まだ要約を作っていないため、議案を載せていません。新しい定例会から順に作っています。"
                  : `要約ができた ${bills.length}件を載せています。残りの ${unsummarized}件は要約を作っている途中です。`
              }
            />
          </p>
        )}
      </div>

      {/* 結果の図などを飛ばして、すぐ一覧を見たい人のために */}
      {(bills.length > 0 || comingSoonBills.length > 0) && (
        <JumpBackLink targetId="session-bills" direction="down">
          議案の一覧へ
        </JumpBackLink>
      )}

      {/* 終わった回は、結果ごとの議案の数（評価は書かない） */}
      {results && results.total > 0 && session.slug && (
        <SessionResultsSummary
          slug={session.slug}
          results={results}
          hasUnsummarized={unsummarized > 0}
          listedIds={listedIds}
        />
      )}

      {session.slug && (
        <SessionFactionSides
          slug={session.slug}
          factions={factions}
          totalVotes={results?.voted ?? 0}
          listedIds={listedIds}
        />
      )}

      {/* ほかの回・ほかの年へ */}
      <SideRail>
        <div className="rounded-2xl border border-mirai-panel bg-white p-4">
          <SessionYearNav
            sessions={allSessions}
            currentSlug={session.slug ?? undefined}
            heading="ほかの回を見る"
          />
        </div>
      </SideRail>

      {/* フィルター付き議案リスト（coming soon含む） */}
      {bills.length === 0 && comingSoonBills.length === 0 ? (
        <p className="text-center py-12 text-muted-foreground">
          <Phrased
            text={
              unsummarized > 0
                ? "要約ができしだい、ここに載せます"
                : "この定例会の議案は、まだありません"
            }
          />
        </p>
      ) : (
        <BillListWithStatusFilter
          bills={bills}
          comingSoonBills={comingSoonBills}
          tagOrder={tagOrder}
          picks={
            results
              ? buildSessionPicks(results.results, factions, hiddenFactionNote)
              : undefined
          }
          cardTitles={buildPhrasedBillTitles(bills)}
        />
      )}

      <AboutCouncilSessions />

      {/* 議会リンク */}
      {session.council_url && (
        <div className="flex items-center gap-1 text-[0.8125rem] font-medium text-mirai-text">
          <span>{withWesternYear(session.name)}のすべての議案は</span>
          <a
            href={session.council_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1"
          >
            <span>{siteConfig.councilName}情報へ</span>
            <ExternalLink className="h-3 w-3" />
            <NewTabNote />
          </a>
        </div>
      )}
    </div>
  );
}
