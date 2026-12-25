import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { YearCouncil } from "@/features/years/server/components/year-council";
import { getYears } from "@/features/years/server/loaders/get-year";
import { pickYear } from "@/features/years/shared/utils/year-view";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = { searchParams: Promise<{ year?: string | string[] }> };

// 議案の数を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

async function readYear(searchParams: Props["searchParams"]) {
  const { year } = await searchParams;
  return pickYear(await getYears(), Array.isArray(year) ? year[0] : year);
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const year = await readYear(searchParams);
  return pageMetadata({
    title: year
      ? `${withWesternYear(eraYear(year))}の${siteConfig.councilName}`
      : "1年の市会",
    description: `${siteConfig.councilName}に1年間で出された議案を、数・テーマ・新しい条例・国への意見書・工事の契約でまとめています。`,
    path: routes.years(year),
  });
}

export default async function Page({ searchParams }: Props) {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <YearCouncil year={await readYear(searchParams)} />
    </Container>
  );
}
