import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { SEARCH_QUERY_MAX_LENGTH } from "@/features/bills/shared/utils/search-query";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { CityFacilities } from "@/features/facilities/server/components/city-facilities";
import { getFacilities } from "@/features/facilities/server/loaders/get-facilities";
import {
  facilityKindLabel,
  pickFacilityKind,
} from "@/features/facilities/shared/utils/facilities-view";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Value = string | string[] | undefined;
type Props = { searchParams: Promise<{ kind?: Value; q?: Value }> };

const first = (value: Value) => (Array.isArray(value) ? value[0] : value);

async function readParams(searchParams: Props["searchParams"]) {
  const { kind, q } = await searchParams;
  const query = (first(q) ?? "").trim().slice(0, SEARCH_QUERY_MAX_LENGTH);
  // 言葉で探したときは、全部の種類から探す
  return { query, kind: query ? undefined : pickFacilityKind(first(kind)) };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { kind } = await readParams(searchParams);
  return pageMetadata({
    title: `市の施設をまかせる相手${kind ? `（${facilityKindLabel(kind)}）` : ""}`,
    description: `地区センターや公園など、市の施設の運営を、どの団体にいつまでまかせるか。${siteConfig.councilName}で決めた議案から一覧にしました。`,
    path: routes.facilities(kind),
  });
}

export default async function Page({ searchParams }: Props) {
  const today = todayInJapan();
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CityFacilities
        facilities={getFacilities(today)}
        today={today}
        {...(await readParams(searchParams))}
      />
    </Container>
  );
}
