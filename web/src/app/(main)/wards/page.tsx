import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import { findWard } from "@/features/bills/shared/utils/bill-wards";
import { WardSummary } from "@/features/wards/server/components/ward-summary";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = { searchParams: Promise<{ ward?: string | string[] }> };

// 議案の数を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

async function readWard(searchParams: Props["searchParams"]) {
  const { ward } = await searchParams;
  return findWard(getWards(), Array.isArray(ward) ? ward[0] : ward);
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const ward = await readWard(searchParams);
  return pageMetadata({
    title: ward ? `${ward}のまとめ` : "区のまとめ",
    description: `${siteConfig.cityName}${ward ?? "の18の区"}の、${siteConfig.councilName}の議案・市の施設・工事をまとめて見られます。`,
    path: routes.wards(ward),
  });
}

export default async function Page({ searchParams }: Props) {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <WardSummary ward={await readWard(searchParams)} />
    </Container>
  );
}
