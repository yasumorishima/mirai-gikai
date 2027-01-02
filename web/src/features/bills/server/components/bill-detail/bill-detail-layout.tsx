import { unstable_rethrow } from "next/navigation";
import { FoldMemory } from "@/components/fold-memory";
import { Container } from "@/components/layouts/container";
import { SideRail } from "@/components/layouts/side-rail";
import { UntilMidnight } from "@/components/until-midnight";
import { siteConfig } from "@/config/site.config";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { BillContentsNav } from "@/features/bills/client/components/bill-detail/bill-contents-nav";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { readUpcomingSessions } from "@/features/council-sessions/server/loaders/get-council-schedule";
import {
  buildScheduleView,
  findNextPlenary,
} from "@/features/council-sessions/shared/utils/council-schedule";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { FacilityListLink } from "@/features/facilities/server/components/facility-list-link";
import { OtherManagerTerms } from "@/features/facilities/server/components/other-manager-terms";
import {
  getFacilityKindOfBill,
  getManagerTerms,
} from "@/features/facilities/server/loaders/get-facilities";
import { InterviewLandingSection } from "@/features/interview-config/client/components/interview-landing-section";
import { getInterviewConfig } from "@/features/interview-config/server/loaders/get-interview-config";
import { BillInterviewOpinionsSection } from "@/features/interview-report/server/components/bill-interview-opinions-section";
import {
  getPublicReportsByBillId,
  type PublicInterviewReport,
} from "@/features/interview-report/server/loaders/get-public-reports-by-bill-id";
import { PlaceAround } from "@/features/places/server/components/place-around";
import { findPlace } from "@/features/places/shared/utils/places";
import { RecordRecentBill } from "@/features/saved-bills/client/components/record-recent-bill";
import { SaveBillButton } from "@/features/saved-bills/client/components/save-bill-button";
import { BundledContracts } from "@/features/works/server/components/bundled-contracts";
import { ContractNow } from "@/features/works/server/components/contract-now";
import {
  getBundledContracts,
  getContractOfBill,
} from "@/features/works/server/loaders/get-works";
import { Phrased } from "@/lib/phrase/phrased";
import { retrySoon } from "@/lib/refresh-at-midnight";
import { routes } from "@/lib/routes";
import { BillDetailClient } from "../../../client/components/bill-detail/bill-detail-client";
import { BillDisclaimer } from "../../../client/components/bill-detail/bill-disclaimer";
import { BillStatusProgress } from "../../../client/components/bill-detail/bill-status-progress";
import { GlossaryPeek } from "../../../client/components/bill-detail/glossary-peek";
import type { BillWithContent } from "../../../shared/types";
import { billNoun } from "../../../shared/utils/bill-noun";
import {
  isUndecided,
  plenarySessionsForBill,
  skipsDeliberation,
} from "../../../shared/utils/bill-progress";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import {
  dropShownResult,
  listBillSections,
} from "../../../shared/utils/bill-sections";
import {
  decidedWithoutCommittee,
  decisionLine,
} from "../../../shared/utils/bill-vote-summary";
import { findNeighborBills } from "../../../shared/utils/neighbor-bills";
import { ordinancesOfBill } from "../../../shared/utils/ordinance-history";
import { splitBillContent } from "../../../shared/utils/split-bill-content";
import { getAccountHistory } from "../../loaders/get-account-history";
import { getBillHeadlines } from "../../loaders/get-bill-headlines";
import { getBillSources } from "../../loaders/get-bill-sources";
import { getBillStarts } from "../../loaders/get-bill-starts";
import { getBillVotes } from "../../loaders/get-bill-votes";
import { getBillWards } from "../../loaders/get-bill-wards";
import { getBillsByCouncilSession } from "../../loaders/get-bills-by-council-session";
import { ordinanceSource } from "../../loaders/get-ordinance-changes";
import { getOrdinanceHistory } from "../../loaders/get-ordinance-history";
import { getThemeNeighbors } from "../../loaders/search-published-bills";
import { BillShareButtons } from "../share/bill-share-buttons";
import { BillAbout } from "./bill-about";
import { ACCOUNT_HISTORY_ID, BillAccountHistory } from "./bill-account-history";
import { BillContent } from "./bill-content";
import { BillDetailHeader } from "./bill-detail-header";
import { BillNeighbors } from "./bill-neighbors";
import {
  BillOrdinanceHistory,
  ORDINANCE_HISTORY_ID,
} from "./bill-ordinance-history";
import { BILL_ORDINANCES_ID, BillOrdinances } from "./bill-ordinances";
import { BILL_SOURCES_ID, BillSourcesCard } from "./bill-sources-card";
import { BillThemeNeighbors, THEME_NEIGHBORS_ID } from "./bill-theme-neighbors";
import { BillVoteCard } from "./bill-vote-card";

const BILL_DECISION_ID = "bill-decision";

/** 本文の下の、まとまりごとの見出し */
const GROUP_HEADING_CLASS = "mb-3 text-[1.375rem] font-bold";

/** 誤りを知らせる先。このサイトのフォームなら、どの議案かを引き継ぐ（未設定なら出さない） */
function billReportHref(billId: string): string | undefined {
  const report: string = siteConfig.externalLinks.report;
  if (!report) return undefined;
  return report === routes.contact() ? routes.contactAboutBill(billId) : report;
}

interface BillDetailLayoutProps {
  bill: BillWithContent;
  currentDifficulty: DifficultyLevelEnum;
}

export async function BillDetailLayout({
  bill,
  currentDifficulty,
}: BillDetailLayoutProps) {
  const votes = getBillVotes(bill.id);
  const contract = getContractOfBill(bill.id);
  const bundled = getBundledContracts(bill.id);
  const managerTerms = getManagerTerms(bill.id);
  const noun = billNoun(bill.bill_number);
  const { body, sourceNotes, committee } = splitBillContent(
    dropShownResult(
      bill.bill_content?.content ?? "",
      bill.status,
      getResultLabel(bill),
      bill.status_note
    )
  );
  const place = findPlace(bill.id);
  const facilityKind = getFacilityKindOfBill(bill.id);
  // 議案が出た定例会（パンくずと、賛否の欄で使う。ヘッダーと同じキャッシュ）
  // 読めなくてもページは出す（パンくずの定例会を省くだけ）
  const allSessions = await getAllCouncilSessions().catch(async (e) => {
    unstable_rethrow(e);
    console.error("定例会の一覧を読めませんでした", e);
    await retrySoon();
    return [];
  });
  const session =
    allSessions.find((s) => s.id === bill.council_session_id) ?? null;
  // 賛否が無い議案だけ、会期の始まりの日で「一覧がまだ無い時期か」を見る
  const sessionStartDate =
    votes.length === 0 ? (session?.start_date ?? null) : null;

  // いくつもの条例が変わる議案なら、その条例を並べる
  const ordinances = ordinancesOfBill(bill, ordinanceSource);

  // 同じ条例のほかの議案（読めなくてもページは出す。欄を出さないだけ）
  const ordinanceHistoryPromise = getOrdinanceHistory(bill).catch(async (e) => {
    unstable_rethrow(e);
    console.error("同じ条例の議案を読めませんでした", e);
    await retrySoon();
    return null;
  });

  // 同じ条例のほかの議案の、要約の題（読めなければ正式な名前を出す）
  const ordinanceTitlesPromise = ordinanceHistoryPromise
    .then((history) =>
      getBillHeadlines(
        (history?.items ?? []).filter((i) => i.published).map((i) => i.id)
      )
    )
    .then((found) => new Map([...found].map(([id, b]) => [id, b.title])))
    .catch(async (e) => {
      unstable_rethrow(e);
      console.error("同じ条例の議案の題を読めませんでした", e);
      await retrySoon();
      return new Map<string, string>();
    });

  // 予算・決算なら、同じ会計のほかの議案（読めなくてもページは出す）
  const accountHistoryPromise = getAccountHistory(bill).catch(async (e) => {
    unstable_rethrow(e);
    console.error("同じ会計の議案を読めませんでした", e);
    await retrySoon();
    return null;
  });

  // 同じ定例会の前後の議案（定例会の一覧と同じキャッシュ。読めなくてもページは出す）
  const neighborsPromise = session
    ? getBillsByCouncilSession(session.id)
        .then((bills) => findNeighborBills(bills, bill.id))
        .catch(async (e) => {
          unstable_rethrow(e);
          console.error("同じ定例会の議案を読めませんでした", e);
          await retrySoon();
          return null;
        })
    : null;

  // インタビュー機能が無効なら読まない（無効のときはインタビューの表が無いデータベースもある）
  const [
    [interviewConfig, publicReportsResult],
    ordinanceHistory,
    ordinanceTitles,
    accountHistory,
    neighbors,
    sources,
  ] = await Promise.all([
    siteConfig.features.aiInterview
      ? Promise.all([
          getInterviewConfig(bill.id),
          getPublicReportsByBillId(bill.id),
        ])
      : Promise.resolve([
          null,
          { reports: [] as PublicInterviewReport[], totalCount: 0 },
        ] as const),
    ordinanceHistoryPromise,
    ordinanceTitlesPromise,
    accountHistoryPromise,
    neighborsPromise,
    getBillSources(session?.slug, bill.bill_number),
  ]);

  // 同じテーマの議案（ほかの欄に出ているものは除く。読めなくてもページは出す）
  const theme = bill.tags?.[0];
  const themeNeighbors = theme
    ? await getThemeNeighbors(
        theme.id,
        bill.id,
        new Set([
          ...(ordinanceHistory?.items ?? []).map((item) => item.id),
          ...[
            ...(accountHistory?.sameYear ?? []),
            ...(accountHistory?.otherYears ?? []),
          ].map((item) => item.id),
          ...[neighbors?.previous, neighbors?.next].flatMap((b) => b?.id ?? []),
        ])
      ).catch(async (e) => {
        unstable_rethrow(e);
        console.error("同じテーマの議案を読めませんでした", e);
        await retrySoon();
        return [];
      })
    : [];

  // まだ決まっていない議案には、次の本会議の日を出す
  const today = todayInJapan();
  const nextPlenary = isUndecided(bill.status)
    ? findNextPlenary(
        buildScheduleView(
          plenarySessionsForBill(
            readUpcomingSessions(),
            bill.status,
            session?.slug
          ),
          today
        ),
        today
      )
    : null;

  // 報告の了承や撤回は、採決をしていないので「決まった」とは言わない
  const decisionHeading = isUndecided(bill.status)
    ? "いまどこまで進んだか"
    : skipsDeliberation(bill.status, getResultLabel(bill))
      ? "どうなったか"
      : "どう決まったか";

  // 本文の見出しと、本文の下の欄（出ているものだけ）
  const sections = [
    ...listBillSections(body),
    { id: BILL_DECISION_ID, label: decisionHeading },
    { id: "bill-more", label: "もっと知る" },
    ...(sources ? [{ id: BILL_SOURCES_ID, label: "もとの資料" }] : []),
    ...(ordinances.length > 1
      ? [{ id: BILL_ORDINANCES_ID, label: "この議案で変わる条例" }]
      : []),
    ...(ordinanceHistory
      ? [{ id: ORDINANCE_HISTORY_ID, label: "同じ条例のほかの議案" }]
      : []),
    ...(accountHistory
      ? [{ id: ACCOUNT_HISTORY_ID, label: "同じ会計のほかの議案" }]
      : []),
    ...(themeNeighbors.length > 0
      ? [{ id: THEME_NEIGHBORS_ID, label: "同じテーマの議案" }]
      : []),
    ...(neighbors ? [{ id: "neighbors-heading", label: "続けて読む" }] : []),
  ];

  const savedBill = {
    id: bill.id,
    title: bill.bill_content?.title ?? bill.name,
    session: session?.name ?? "",
  };

  return (
    <div className="container mx-auto max-w-4xl">
      {/* 目次から「同じテーマの議案」へ来たら開き、戻ったときも同じ形にする */}
      <FoldMemory />
      {/*
        テキスト選択機能とチャット連携の実装パターン:
        - BillContentはServer Componentのまま保持（SSRによる高速な初期レンダリング）
        - BillDetailClientでクライアントサイド機能（テキスト選択、チャット連携）を提供
        - このパターンによりSSRを保持しつつインタラクティブ機能を実装
      */}
      <BillDetailClient
        bill={bill}
        currentDifficulty={currentDifficulty}
        hasInterviewConfig={interviewConfig != null}
      >
        <BillDetailHeader
          bill={bill}
          session={session}
          hasInterviewConfig={interviewConfig != null}
          starts={getBillStarts(bill.id)}
          wards={getBillWards(bill.id)}
          decision={decisionLine(votes)}
          period={managerTerms.period}
          difficulty={currentDifficulty}
        />
        <Container>
          {/* 説明の本文を、進み具合や目次より先に見せる */}
          <BillContent
            // もとの資料の欄が出ないときは、断り書きを本文に残す
            markdown={sources ? body : [body, ...sourceNotes].join("\n\n")}
            difficulty={currentDifficulty}
          />
          <GlossaryPeek />
        </Container>
      </BillDetailClient>

      <Container>
        {/* どこまで進み、どう決まったか */}
        <section aria-labelledby={BILL_DECISION_ID} className="my-8">
          <h2 id={BILL_DECISION_ID} className={GROUP_HEADING_CLASS}>
            <Phrased text={decisionHeading} />
          </h2>
          {isUndecided(bill.status) && <UntilMidnight />}
          <div className="joined-folds rounded-2xl border border-mirai-panel bg-white">
            <BillStatusProgress
              status={bill.status}
              statusNote={bill.status_note}
              resultLabel={getResultLabel(bill)}
              billName={bill.name}
              billNumber={bill.bill_number}
              noCommittee={decidedWithoutCommittee(votes)}
              nextPlenary={nextPlenary}
              noun={noun}
              committee={committee}
            />
            {/* 会派の賛否（市の賛否一覧から。無い議案は出さない） */}
            <BillVoteCard
              votes={votes}
              billNumber={bill.bill_number}
              sessionStartDate={sessionStartDate}
            />
          </div>
        </section>

        {/* 広い画面で本文の横に出す目次。狭い画面では、下の欄が短いので出さない */}
        {sections.length >= 2 && (
          <SideRail className="hidden wide:block">
            <BillContentsNav sections={sections} />
          </SideRail>
        )}

        {publicReportsResult.totalCount > 0 && (
          <div className="my-8">
            <BillInterviewOpinionsSection
              billId={bill.id}
              reports={publicReportsResult.reports}
              totalCount={publicReportsResult.totalCount}
            />
          </div>
        )}
        {siteConfig.features.aiInterview && interviewConfig != null && (
          <div className="my-8">
            <InterviewLandingSection billId={bill.id} />
          </div>
        )}

        {/* 似た形の欄が続くと見分けにくいので、1 つの箱の行にする。長いものは畳んでおく */}
        <section aria-labelledby="bill-more" className="my-8">
          <h2 id="bill-more" className={GROUP_HEADING_CLASS}>
            <Phrased text="もっと知る" />
          </h2>
          <div className="joined-folds rounded-2xl border border-mirai-panel bg-white">
            <BillAbout
              bill={bill}
              opinionCount={publicReportsResult.totalCount}
            />
            {contract && <ContractNow contract={contract} billId={bill.id} />}
            {sources && (
              <BillSourcesCard
                sources={sources}
                noun={noun}
                notes={sourceNotes}
              />
            )}
            {bundled.length > 0 && <BundledContracts contracts={bundled} />}
            {place && (
              <PlaceAround
                place={place}
                bill={{
                  id: bill.id,
                  title: bill.bill_content?.title ?? bill.name,
                  summary: bill.bill_content?.summary,
                }}
              />
            )}
            {facilityKind && <FacilityListLink kind={facilityKind} />}
            {managerTerms.others.length > 0 && (
              <OtherManagerTerms terms={managerTerms.others} />
            )}
            {ordinances.length > 1 && (
              <BillOrdinances ordinances={ordinances} />
            )}
            {ordinanceHistory && (
              <BillOrdinanceHistory
                ordinances={ordinanceHistory.ordinances}
                items={ordinanceHistory.items}
                titles={ordinanceTitles}
              />
            )}
            {accountHistory && <BillAccountHistory {...accountHistory} />}
            {theme && themeNeighbors.length > 0 && (
              <BillThemeNeighbors
                theme={theme}
                bills={themeNeighbors}
                sessionNameById={
                  new Map(
                    allSessions.map((s) => [s.id, withWesternYear(s.name)])
                  )
                }
              />
            )}
          </div>
        </section>

        {session && neighbors && (
          <div className="my-8">
            <BillNeighbors
              noun={noun}
              sessionName={session.name}
              sessionSlug={session.slug}
              neighbors={neighbors}
            />
          </div>
        )}
      </Container>

      {/* ここから下は、議案ではなくこのページのこと（トップの終わりと同じ帯で分ける） */}
      <div className="about-band mt-10 bg-mirai-about py-7 print:bg-transparent">
        <Container>
          <h2 className="sr-only">このページについて</h2>
          <div className="flex flex-col gap-3">
            {/* 読み終えてからも、教えたり、はさんだりできるように */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] items-start gap-3 print:hidden">
              <BillShareButtons bill={bill} />
              <SaveBillButton compact bill={savedBill} />
            </div>
            <RecordRecentBill {...savedBill} />
            {/* データの出典と免責事項 */}
            <BillDisclaimer reportHref={billReportHref(bill.id)} />
          </div>
        </Container>
      </div>
    </div>
  );
}
