import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { CityWorks } from "@/features/works/server/components/city-works";
import { getWorks } from "@/features/works/server/loaders/get-works";
import {
  pickWorkKind,
  workKindLabel,
} from "@/features/works/shared/utils/works-view";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = { searchParams: Promise<{ kind?: string | string[] }> };

async function readKind(searchParams: Props["searchParams"]) {
  const { kind } = await searchParams;
  return pickWorkKind(getWorks(), Array.isArray(kind) ? kind[0] : kind);
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const kind = await readKind(searchParams);
  return pageMetadata({
    title: `市の工事${kind ? `（${workKindLabel(kind)}）` : ""}`,
    description: `${siteConfig.councilName}で契約を決めた大きな工事を、いまの金額と、いつまでかの一覧で見られます。`,
    path: routes.works(kind),
  });
}

export default async function Page({ searchParams }: Props) {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CityWorks
        works={getWorks()}
        kind={await readKind(searchParams)}
        today={todayInJapan()}
      />
    </Container>
  );
}
