import type { Metadata } from "next";
import { Suspense } from "react";
import { FoldMemory } from "@/components/fold-memory";
import { PhoneSwitches } from "@/components/header/phone-switches";
import { Container } from "@/components/layouts/container";
import { About } from "@/components/top/about";
import { LookLinks } from "@/components/top/look-links";
import { TeamMirai } from "@/components/top/team-mirai";
import { siteConfig } from "@/config/site.config";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { CurrentSessionBillsSection } from "@/features/bills/server/components/current-session-bills-section";
import { FeaturedBillSection } from "@/features/bills/server/components/featured-bill-section";
import { HomeSearch } from "@/features/bills/server/components/home-search";
import { getSummaryProgress } from "@/features/bills/server/loaders/get-summary-progress";
import { loadHomeData } from "@/features/bills/server/loaders/load-home-data";
import type { BillWithContent } from "@/features/bills/shared/types";
import {
  sessionCountText,
  summaryProgressLine,
} from "@/features/bills/shared/utils/summary-progress";
import { HomeChatClient } from "@/features/chat/client/components/home-chat-client";
import { CurrentCouncilSession } from "@/features/council-sessions/client/components/current-council-session";
import { getUpcomingSessions } from "@/features/council-sessions/server/loaders/get-council-schedule";
import { getCurrentCouncilSession } from "@/features/council-sessions/server/loaders/get-current-council-session";
import {
  buildScheduleView,
  findNextPlenary,
  findOpenSession,
} from "@/features/council-sessions/shared/utils/council-schedule";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import {
  LanguageLinks,
  LanguagesLink,
} from "@/features/languages/server/components/language-links";
import { CityBanner } from "@/features/places/server/components/city-banner";
import {
  WeatherStrip,
  WeatherStripSkeleton,
} from "@/features/weather/server/components/weather-strip";
import { routes } from "@/lib/routes";
import { FEED_ALTERNATES, OG_IMAGE } from "@/lib/seo/page-metadata";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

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

/** 広い画面では、本文を 2 列にする分だけ広げる（main-layout.tsx がトップだけ幅の上限を外す） */
const HOME_WIDTH = "wide:max-w-[71.5rem]";

export default async function Home() {
  const {
    featuredBills,
    themeChips,
    activeSessionSlug,
    activeSessionName,
    activeSessionBills,
  } = await loadHomeData();

  const today = todayInJapan();
  // ゆくゆくタグ機能がマージされたらBFFに統合する
  const [currentSession, currentDifficulty, summaryProgress, upcomingSessions] =
    await Promise.all([
      getCurrentCouncilSession(today),
      getDifficultyLevel(),
      getSummaryProgress(),
      getUpcomingSessions(),
    ]);
  const schedule = buildScheduleView(upcomingSessions, today);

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
      {/* 横浜駅のあたりの天気の帯（いちばん上に、画面の端から端まで。広い画面では本文の幅。ページを待たせないよう後から出す。読めないときは出さない）。
          上は、スマホで上に付けた帯（1 行）の分だけ空けて、すぐ下に付ける。layout の -mt-6 と、
          字をとても大きくしているときの header-client の -mb-20 とそろえてある */}
      <div
        className={`pt-20 md:pt-5 print:pt-0 wide:mx-auto wide:px-8 ${HOME_WIDTH}`}
      >
        <Suspense fallback={<WeatherStripSkeleton />}>
          <WeatherStrip />
        </Suspense>
      </div>

      <Container className={HOME_WIDTH}>
        <div className="flex flex-col gap-3 pt-4 md:pt-6 print:pt-0 wide:grid wide:grid-cols-[minmax(0,1fr)_auto] wide:items-center wide:gap-x-8 wide:gap-y-0 wide:pt-5">
          {/* 1 行に入らない幅では「、」で折る */}
          <h1 className="text-[1.375rem] font-bold leading-snug text-black md:text-2xl wide:text-[1.75rem]">
            <span className="inline-block">横浜市会の議案を、</span>
            <span className="inline-block">やさしい言葉で</span>
          </h1>
          <div className="wide:col-start-2 wide:row-span-2 wide:row-start-1">
            <CurrentCouncilSession
              scheduledSession={findOpenSession(schedule)}
              nextPlenary={findNextPlenary(schedule, today)}
              hasSessionBills={
                currentSession !== null &&
                currentSession.slug === activeSessionSlug &&
                activeSessionBills.length > 0
              }
              session={currentSession}
            />
          </div>
          <div className="max-md:hidden">
            <LanguageLinks />
          </div>
          {/* スマホの幅では、スイッチと言葉の案内を 1 段にまとめる（幅のある画面では、スイッチはヘッダーに並んでいる） */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 md:hidden print:hidden">
            <PhoneSwitches difficultyLevel={currentDifficulty} chips />
            <LanguagesLink />
          </div>
        </div>
      </Container>

      {/* 新しい議案と、探す欄。広い画面では横に並べる */}
      <Container className={HOME_WIDTH}>
        <div className="flex flex-col gap-6 pt-5 md:pt-6 wide:grid wide:grid-cols-[minmax(0,1fr)_25rem] wide:items-start wide:gap-9">
          {/* いちばん新しい定例会の議案（開いてすぐ、何が決まったかが見えるように上に置く） */}
          {activeSessionName && (
            <CurrentSessionBillsSection
              sessionName={activeSessionName}
              sessionSlug={activeSessionSlug}
              bills={activeSessionBills}
              countText={sessionCountText(
                activeSessionName,
                activeSessionBills.length,
                summaryProgress
              )}
              featuredBillIds={featuredBillIds}
            />
          )}
          <HomeSearch themes={themeChips} />
        </div>
      </Container>

      {/* 注目の議案セクション */}
      {featuredBills.length > 0 && (
        <Container className={HOME_WIDTH}>
          <div className="pt-8">
            <FeaturedBillSection bills={featuredBills} />
          </div>
        </Container>
      )}

      {/* 市の全体の立体への看板と、図や一覧で市会を見るページへの入口 */}
      <Container className={HOME_WIDTH}>
        <section
          aria-labelledby="look-heading"
          className="flex flex-col gap-2 pt-6 pb-8 wide:pt-9 wide:pb-11"
        >
          <FoldMemory />
          <h2
            id="look-heading"
            className="text-[1.375rem] font-bold leading-[1.48] text-black"
          >
            市会を見る・知る
          </h2>
          <div className="flex flex-col gap-3 wide:grid wide:grid-cols-[24rem_minmax(0,1fr)] wide:gap-4">
            <CityBanner compact />
            <LookLinks />
          </div>
        </section>
      </Container>

      {/* ここから下は、議案ではなく、このサイトのこと（背景の色を変えて分ける） */}
      <About summaryLine={summaryProgressLine(summaryProgress)} />

      {/* チームみらいについて セクション */}
      {siteConfig.features.showTeamMiraiSection && (
        <Container>
          <TeamMirai />
        </Container>
      )}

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
