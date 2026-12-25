import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { CouncilGuide } from "@/features/council-sessions/server/components/council-guide";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "議案が決まるまで",
  description: `${siteConfig.councilName}で、議案が出されてから決まるまでの流れを、絵で説明しています。`,
  path: routes.guide(),
});

export default function Page() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CouncilGuide />
    </Container>
  );
}
