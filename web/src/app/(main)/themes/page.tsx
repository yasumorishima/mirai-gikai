import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { ThemeTrends } from "@/features/bills/server/components/theme-trends";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "テーマの移り変わり",
  description: `${siteConfig.councilName}に出された議案の数を、子育て・交通などのテーマごとに、年で見くらべられます。`,
  path: routes.themes(),
});

// 議案の数を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <ThemeTrends />
    </Container>
  );
}
