import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { CouncilSchedule } from "@/features/council-sessions/server/components/council-schedule";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "定例会の日程",
  description: `${siteConfig.councilName}の定例会の、本会議の日付です。`,
  path: routes.schedule(),
});

type Props = {
  searchParams: Promise<{ session?: string | string[] }>;
};

export default async function SchedulePage({ searchParams }: Props) {
  const { session } = await searchParams;
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CouncilSchedule
        focusSlug={Array.isArray(session) ? session[0] : session}
      />
    </Container>
  );
}
