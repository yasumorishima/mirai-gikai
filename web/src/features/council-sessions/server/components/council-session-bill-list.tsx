import { FileText, Landmark } from "lucide-react";
import { ExternalButton } from "@/components/external-button";
import { FoldGroup } from "@/components/fold-group";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { PageBody } from "@/components/layouts/page-body";
import { RailFold } from "@/components/layouts/rail-fold";
import { SideRail } from "@/components/layouts/side-rail";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { siteConfig } from "@/config/site.config";
import { PageShare } from "@/features/bills/server/components/share/page-share";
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
import { routes } from "@/lib/routes";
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
import { NewestSessionLink } from "./newest-session-link";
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
    <PageBody
      wide
      end={
        session.slug && (
          <PageShare
            message={`${withWesternYear(session.name)}の議案`}
            path={routes.sessionBills(session.slug)}
          />
        )
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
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

        {/* フィルター付き議案リスト（coming soon含む） */}
        {bills.length === 0 && comingSoonBills.length === 0 ? (
          <div className="flex flex-col gap-4">
            {/* 要約がまだのときは、上の説明に書いてある */}
            {unsummarized === 0 && (
              <p className="py-6 text-center text-muted-foreground">
                <Phrased text="この定例会の議案は、まだありません" />
              </p>
            )}
            {isOpen && <NewestSessionLink lead="もう読める、" />}
          </div>
        ) : (
          <BillListWithStatusFilter
            bills={bills}
            comingSoonBills={comingSoonBills}
            tagOrder={tagOrder}
            picks={
              results
                ? buildSessionPicks(
                    results.results,
                    factions,
                    hiddenFactionNote
                  )
                : undefined
            }
            cardTitles={buildPhrasedBillTitles(bills)}
          />
        )}

        {/* 一覧の下に、図・会派・ほかの回を畳んでおく。
          ほかの回は、広い画面では本文の横に出てここから抜けるので、終わりに置く */}
        <FoldGroup>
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
              split={results?.split ?? 0}
              listedIds={listedIds}
            />
          )}
          <AboutCouncilSessions />
          <SideRail>
            <RailFold
              id="other-sessions"
              heading={<IconLabel icon={Landmark}>ほかの回を見る</IconLabel>}
              gist="同じ年のほかの回と、ほかの年"
            >
              <SessionYearNav
                sessions={allSessions}
                currentSlug={session.slug ?? undefined}
                heading={null}
              />
            </RailFold>
          </SideRail>
        </FoldGroup>

        {/* 市のサイトの、もとの一覧 */}
        {session.council_url && (
          <ExternalButton
            href={session.council_url}
            icon={FileText}
            label={`${siteConfig.councilName}のサイトで、この回の議案を見る`}
          />
        )}
      </div>
    </PageBody>
  );
}
