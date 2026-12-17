import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { UpcomingChanges } from "@/features/bills/server/components/upcoming-changes";

export const metadata: Metadata = {
  title: `これから変わること | ${siteConfig.siteName}`,
  description: `${siteConfig.councilName}で決まったきまりなどが、いつから始まるかの一覧です。`,
};

export default function ChangesPage() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <UpcomingChanges />
    </Container>
  );
}
