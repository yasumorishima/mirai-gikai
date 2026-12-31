import type { Metadata } from "next";
import { PageBody } from "@/components/layouts/page-body";
import { siteConfig } from "@/config/site.config";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import {
  CouncilSchedule,
  ScheduleNote,
} from "@/features/council-sessions/server/components/council-schedule";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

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
    <PageBody
      end={
        <>
          <PageShare
            message="横浜市会の定例会の日程"
            path={routes.schedule()}
          />
          <ScheduleNote />
        </>
      }
    >
      <CouncilSchedule
        focusSlug={Array.isArray(session) ? session[0] : session}
      />
    </PageBody>
  );
}
