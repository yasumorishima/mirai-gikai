import { ArrowDown, Search } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { IconLabel } from "@/components/icon-label";
import { Container } from "@/components/layouts/container";
import { PRESS_CLASS } from "@/components/press-style";
import { About } from "@/components/top/about";
import { LookLinks } from "@/components/top/look-links";
import { TeamMirai } from "@/components/top/team-mirai";
import { siteConfig } from "@/config/site.config";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillDisclaimer } from "@/features/bills/client/components/bill-detail/bill-disclaimer";
import { BillSearchForm } from "@/features/bills/client/components/bill-search-form";
import { KindChipNav } from "@/features/bills/client/components/kind-chip-nav";
import { ThemeChipNav } from "@/features/bills/client/components/theme-chip-nav";
import { WardChipNav } from "@/features/bills/client/components/ward-chip-nav";
import { WardMap3d } from "@/features/bills/client/components/ward-map-3d";
import {
  CURRENT_SESSION_BILLS_ID,
  CurrentSessionBillsSection,
} from "@/features/bills/server/components/current-session-bills-section";
import { FeaturedBillSection } from "@/features/bills/server/components/featured-bill-section";
import { PreviousSessionSection } from "@/features/bills/server/components/previous-session-section";
import { SummaryProgressSection } from "@/features/bills/server/components/summary-progress-section";
import { getKindChips } from "@/features/bills/server/loaders/get-bill-kinds";
import { getWardChips } from "@/features/bills/server/loaders/get-bill-wards";
import { getSummaryProgress } from "@/features/bills/server/loaders/get-summary-progress";
import { getWardYears } from "@/features/bills/server/loaders/get-ward-years";
import { loadHomeData } from "@/features/bills/server/loaders/load-home-data";
import type { BillWithContent } from "@/features/bills/shared/types";
import { excludeFeaturedBills } from "@/features/bills/shared/utils/exclude-featured-bills";
import { HomeChatClient } from "@/features/chat/client/components/home-chat-client";
import { CurrentCouncilSession } from "@/features/council-sessions/client/components/current-council-session";
import { SessionYearNav } from "@/features/council-sessions/client/components/session-year-nav";
import { LatestSessionResults } from "@/features/council-sessions/server/components/latest-session-results";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getUpcomingSessions } from "@/features/council-sessions/server/loaders/get-council-schedule";
import { getCurrentCouncilSession } from "@/features/council-sessions/server/loaders/get-current-council-session";
import {
  buildScheduleView,
  findNextPlenary,
  findOpenSession,
} from "@/features/council-sessions/shared/utils/council-schedule";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { LanguageLinks } from "@/features/languages/server/components/language-links";
import { MyWardLink } from "@/features/wards/client/components/my-ward-link";
import {
  WeatherStrip,
  WeatherStripSkeleton,
} from "@/features/weather/server/components/weather-strip";
import { routes } from "@/lib/routes";
import { FEED_ALTERNATES, OG_IMAGE } from "@/lib/seo/page-metadata";

const TOP_TITLE = `${siteConfig.siteName} | 横浜市会の議案をやさしい言葉で`;
// 「市議会」で探す人もいるので、説明には両方の呼び方を入れる
const TOP_DESCRIPTION =
  "横浜市会（横浜市議会）に出された議案を、やさしい言葉で説明しています。令和元年からの議案を、言葉・テーマ・区で探せます。可決・否決などの結果も分かります。";

export const metadata: Metadata = {
  title: TOP_TITLE,
  description: TOP_DESCRIPTION,
  openGraph: {
    title: TOP_TITLE,
    description: TOP_DESCRIPTION,
    url: routes.home(),
    siteName: siteConfig.siteName,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TOP_TITLE,
    description: TOP_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  alternates: { canonical: routes.home(), types: FEED_ALTERNATES },
};

export default async function Home() {
  const {
    featuredBills,
    themeChips,
    previousSessionData,
    activeSessionSlug,
    activeSessionName,
    activeSessionBills,
  } = await loadHomeData();

  const today = todayInJapan();
  // ゆくゆくタグ機能がマージされたらBFFに統合する
  const [
    currentSession,
    currentDifficulty,
    summaryProgress,
    allSessions,
    wardYears,
    upcomingSessions,
    kindChips,
  ] = await Promise.all([
    getCurrentCouncilSession(today),
    getDifficultyLevel(),
    getSummaryProgress(),
    getAllCouncilSessions(),
    getWardYears(),
    getUpcomingSessions(),
    getKindChips(),
  ]);
  const schedule = buildScheduleView(upcomingSessions, today);

  const wardChips = getWardChips();
  const featuredBillIds = new Set(featuredBills.map((b) => b.id));
  // 下の定例会の議案の欄が出るときだけ、上に飛ぶリンクを出す（注目の議案に出たものは下では出さない）
  const showCurrentSessionBills =
    activeSessionName !== null &&
    excludeFeaturedBills(activeSessionBills, featuredBillIds).length > 0;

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
      {/* 画面読み上げで、このページが何かを最初に伝える大見出し（見た目はヘッダーのサイト名で足りる） */}
      <h1 className="sr-only">
        {siteConfig.siteName}：横浜市会の議案をやさしい言葉で
      </h1>
      {/* 本日の定例会（本家と同じく、背景画像は置かずこのカードから始める） */}
      {/* 横浜駅のあたりの天気の帯（ページを待たせないよう後から出す。読めないときは出さない） */}
      <CurrentCouncilSession
        scheduledSession={findOpenSession(schedule)}
        nextPlenary={findNextPlenary(schedule, today)}
        hasSessionBills={
          currentSession !== null &&
          currentSession.slug === activeSessionSlug &&
          activeSessionBills.length > 0
        }
        session={currentSession}
        above={
          <>
            <Container>
              <LanguageLinks />
            </Container>
            <Suspense fallback={<WeatherStripSkeleton />}>
              <WeatherStrip />
            </Suspense>
          </>
        }
      />

      {/* 新しい議案を見に来た人が、下まで送らずに着けるように（押すと下の見出しへ移る） */}
      {showCurrentSessionBills && (
        <Container>
          <div className="pt-4">
            <a
              href={`#${CURRENT_SESSION_BILLS_ID}`}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
            >
              <span className="flex flex-col">
                <span>最新の議案を見る</span>
                <span className="text-xs font-normal text-mirai-text-secondary">
                  {withWesternYear(activeSessionName)}
                </span>
              </span>
              <ArrowDown
                className="size-5 shrink-0 text-primary-accent"
                aria-hidden
              />
            </a>
          </div>
        </Container>
      )}

      {/* 自分の区を残してあれば、その区をすぐ開く */}
      <Container>
        <div className="pt-4">
          <MyWardLink wards={wardChips.map((c) => c.ward)} />
        </div>
      </Container>

      {/* 言葉・テーマで探す・年ごとに各回の議案一覧へ（下まで読まなくても選べるよう上に置く） */}
      <Container>
        <div className="pt-4">
          <div className="flex flex-col gap-5 rounded-2xl border border-mirai-panel bg-white p-4">
            <div className="flex flex-col gap-2">
              <h2 className="text-base font-bold">
                <IconLabel icon={Search}>言葉で探す</IconLabel>
              </h2>
              <BillSearchForm />
            </div>
            <ThemeChipNav chips={themeChips} />
            <WardChipNav chips={wardChips} />
            <KindChipNav chips={kindChips} />
            <SessionYearNav sessions={allSessions} />
          </div>
        </div>
      </Container>

      {/* 図や一覧で市会を見るページへの入口 */}
      <Container>
        <div className="pt-4">
          <LookLinks />
        </div>
      </Container>

      {/* いちばん新しい定例会の結果（くわしい図のある定例会のページへの入口） */}
      <Container>
        <div className="pt-4">
          <LatestSessionResults sessions={allSessions} today={today} />
        </div>
      </Container>

      {/* 文字だけでなく、目で見て分かるように（区ごとの議案の数） */}
      <Container>
        <div className="pt-4">
          <WardMap3d chips={wardChips} years={wardYears} />
        </div>
      </Container>

      {/* 議案一覧セクション */}
      <Container className="">
        <div className="py-10">
          <div className="flex flex-col gap-16">
            {/* 要約の進み具合（新しい定例会から順に足している） */}
            <SummaryProgressSection progress={summaryProgress} />

            {/* 注目の議案セクション */}
            <FeaturedBillSection bills={featuredBills} />

            {/* 開会中の定例会の議案 */}
            {showCurrentSessionBills && activeSessionName && (
              <CurrentSessionBillsSection
                sessionName={activeSessionName}
                sessionSlug={activeSessionSlug}
                bills={activeSessionBills}
                featuredBillIds={featuredBillIds}
              />
            )}
          </div>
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
          bills={activeSessionBills
            .concat(featuredBills)
            .map(toBillChatContext)}
        />
      )}
    </>
  );
}
