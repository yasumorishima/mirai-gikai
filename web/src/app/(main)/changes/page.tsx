import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { UpcomingChanges } from "@/features/bills/server/components/upcoming-changes";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "これから変わること",
  description: `${siteConfig.councilName}で決まったきまりなどが、いつから始まるかの一覧です。`,
  path: routes.upcomingChanges(),
});

export default function ChangesPage() {
  return <UpcomingChanges />;
}
