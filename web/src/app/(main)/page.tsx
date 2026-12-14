import { Container } from "@/components/layouts/container";
import { About } from "@/components/top/about";

import { TeamMirai } from "@/components/top/team-mirai";
import { siteConfig } from "@/config/site.config";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillDisclaimer } from "@/features/bills/client/components/bill-detail/bill-disclaimer";
import { BillSearchForm } from "@/features/bills/client/components/bill-search-form";
import { BillsByTagSection } from "@/features/bills/server/components/bills-by-tag-section";
import { CurrentSessionBillsSection } from "@/features/bills/server/components/current-session-bills-section";
import { FeaturedBillSection } from "@/features/bills/server/components/featured-bill-section";
import { PreviousSessionSection } from "@/features/bills/server/components/previous-session-section";
import { SummaryProgressSection } from "@/features/bills/server/components/summary-progress-section";
import { getSummaryProgress } from "@/features/bills/server/loaders/get-summary-progress";
import { loadHomeData } from "@/features/bills/server/loaders/load-home-data";
import type { BillWithContent } from "@/features/bills/shared/types";
import { HomeChatClient } from "@/features/chat/client/components/home-chat-client";
import { CurrentCouncilSession } from "@/features/council-sessions/client/components/current-council-session";
import { SessionYearNav } from "@/features/council-sessions/client/components/session-year-nav";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getCurrentCouncilSession } from "@/features/council-sessions/server/loaders/get-current-council-session";
import { getJapanTime } from "@/lib/utils/date";

export default async function Home() {
  const {
    billsByTag,
    featuredBills,
    previousSessionData,
    activeSessionSlug,
    activeSessionName,
    activeSessionBills,
  } = await loadHomeData();

  // ゆくゆくタグ機能がマージされたらBFFに統合する
  const [currentSession, currentDifficulty, summaryProgress, allSessions] =
    await Promise.all([
      getCurrentCouncilSession(getJapanTime()),
      getDifficultyLevel(),
      getSummaryProgress(),
      getAllCouncilSessions(),
    ]);

  const featuredBillIds = new Set(featuredBills.map((b) => b.id));

  const toBillChatContext = (bill: BillWithContent) => {
    return {
      name: `${bill.bill_content?.title}（${bill.name}）`,
      summary: bill.bill_content?.summary,
      tags: bill.tags?.map((tag) => tag.label) || [],
      isFeatured: featuredBills.some((b) => b.id === bill.id),
    };
  };

  return (
    <>
      {/* 本日の定例会（本家と同じく、背景画像は置かずこのカードから始める） */}
      <CurrentCouncilSession session={currentSession} />

      {/* 言葉で探す・年ごとに各回の議案一覧へ（下まで読まなくても選べるよう上に置く） */}
      <Container>
        <div className="pt-4">
          <div className="flex flex-col gap-5 rounded-2xl bg-white p-4">
            <div className="flex flex-col gap-2">
              <h2 className="text-base font-bold">言葉で探す</h2>
              <BillSearchForm />
            </div>
            <SessionYearNav sessions={allSessions} />
          </div>
        </div>
      </Container>

      {/* 議案一覧セクション */}
      <Container className="">
        <div className="py-10">
          <main className="flex flex-col gap-16">
            {/* 要約の進み具合（新しい定例会から順に毎日足している） */}
            <SummaryProgressSection progress={summaryProgress} />

            {/* 注目の議案セクション */}
            <FeaturedBillSection bills={featuredBills} />

            {/* タグ別議案一覧セクション */}
            <BillsByTagSection
              billsByTag={billsByTag}
              featuredBillIds={featuredBillIds}
              sessionSlug={activeSessionSlug}
            />

            {/* タグがまだ無いときは開会中の定例会の議案 */}
            {activeSessionName && (
              <CurrentSessionBillsSection
                sessionName={activeSessionName}
                sessionSlug={activeSessionSlug}
                bills={activeSessionBills}
                featuredBillIds={featuredBillIds}
              />
            )}
          </main>
        </div>
      </Container>
      {/* 前回の定例会セクション（Archive） */}
      {previousSessionData && (
        <div className="bg-mirai-surface-muted py-10">
          <Container>
            <PreviousSessionSection
              session={previousSessionData.session}
              bills={previousSessionData.bills}
              totalBillCount={previousSessionData.totalBillCount}
            />
          </Container>
        </div>
      )}

      <Container>
        {/* このサービスについて セクション */}
        <About />

        {/* チームみらいについて セクション */}
        <TeamMirai />

        {/* 免責事項 */}
        <BillDisclaimer />
      </Container>

      {/* チャット機能 */}
      {siteConfig.features.aiChat && (
        <HomeChatClient
          currentDifficulty={currentDifficulty}
          bills={billsByTag
            .flatMap((x) => x.bills)
            .concat(featuredBills)
            .map(toBillChatContext)}
        />
      )}
    </>
  );
}
