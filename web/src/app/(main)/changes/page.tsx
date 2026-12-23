import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { UpcomingChanges } from "@/features/bills/server/components/upcoming-changes";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "これから変わること",
  description: `${siteConfig.councilName}で決まったきまりなどが、いつから始まるかの一覧です。`,
  path: routes.upcomingChanges(),
});

export default function ChangesPage() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <UpcomingChanges />
    </Container>
  );
}
