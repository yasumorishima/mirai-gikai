import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { CouncilWords } from "@/features/words/server/components/council-words";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "市会のことば",
  description: `${siteConfig.councilName}の議案によく出てくる言葉（請願・専決処分・補正予算など）を、やさしく短く説明しています。`,
  path: routes.words(),
});

export default function WordsPage() {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CouncilWords />
    </Container>
  );
}
