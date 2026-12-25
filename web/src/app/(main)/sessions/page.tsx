import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { SessionOverview } from "@/features/council-sessions/server/components/session-overview";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "これまでの定例会",
  description: `${siteConfig.councilName}の定例会・臨時会ごとの、議案の数と多かったテーマを見くらべられます。`,
  path: routes.sessions(),
});

// 議案の数を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

export default function SessionsPage() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <SessionOverview />
    </Container>
  );
}
