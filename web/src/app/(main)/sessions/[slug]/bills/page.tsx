import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { getBillsByCouncilSession } from "@/features/bills/server/loaders/get-bills-by-council-session";
import { getComingSoonBillsBySession } from "@/features/bills/server/loaders/get-coming-soon-bills-by-session";
import { getCouncilSessionBillCount } from "@/features/bills/server/loaders/get-council-session-bill-count";
import { getThemeChips } from "@/features/bills/server/loaders/get-theme-chips";
import { CouncilSessionBillList } from "@/features/council-sessions/server/components/council-session-bill-list";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getCouncilSessionBySlug } from "@/features/council-sessions/server/loaders/get-council-session-by-slug";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { formatSessionPeriod } from "@/features/council-sessions/shared/utils/session-period";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const session = await getCouncilSessionBySlug(slug);

  if (!session) {
    return { title: "定例会が見つかりません" };
  }

  const name = withWesternYear(session.name);
  return pageMetadata({
    title: `${name}の議案一覧`,
    description: `${siteConfig.councilName}の${name}（${formatSessionPeriod(session.start_date, session.end_date)}）に出された議案と、その結果の一覧です。やさしい言葉の説明つき。`,
    path: routes.sessionBills(slug),
  });
}

export default async function SessionBillsPage({ params }: Props) {
  const { slug } = await params;
  const session = await getCouncilSessionBySlug(slug);

  if (!session) {
    notFound();
  }

  const [bills, comingSoonBills, allSessions, totalBillCount, themeChips] =
    await Promise.all([
      getBillsByCouncilSession(session.id),
      getComingSoonBillsBySession(session.id),
      getAllCouncilSessions(),
      getCouncilSessionBillCount(session.id),
      // 並べる順に使うだけなので、読めなくてもページは出す（並びは出てきた順）
      getThemeChips().catch(() => []),
    ]);

  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <Suspense>
        <CouncilSessionBillList
          session={session}
          allSessions={allSessions}
          bills={bills}
          comingSoonBills={comingSoonBills}
          totalBillCount={totalBillCount}
          tagOrder={themeChips.map((chip) => chip.id)}
        />
      </Suspense>
    </Container>
  );
}
