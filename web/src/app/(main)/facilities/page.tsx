import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import { findWard } from "@/features/bills/shared/utils/bill-wards";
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
type Props = {
  searchParams: Promise<{ kind?: Value; ward?: Value; q?: Value }>;
};

const first = (value: Value) => (Array.isArray(value) ? value[0] : value);

async function readParams(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const query = (first(params.q) ?? "")
    .trim()
    .slice(0, SEARCH_QUERY_MAX_LENGTH);
  // 言葉・区・種類の順に見て、1 つだけ使う
  const ward = query ? undefined : findWard(getWards(), first(params.ward));
  const kind = query || ward ? undefined : pickFacilityKind(first(params.kind));
  return { query, ward, kind };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { kind, ward } = await readParams(searchParams);
  const what = ward ?? (kind && facilityKindLabel(kind));
  return pageMetadata({
    title: `市の施設をまかせる相手${what ? `（${what}）` : ""}`,
    description: `地区センターや公園など、市の施設の運営を、どの団体にいつまでまかせるか。${siteConfig.councilName}で決めた議案から一覧にしました。`,
    path: ward ? routes.facilitiesOfWard(ward) : routes.facilities(kind),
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
        wards={getWards()}
        {...(await readParams(searchParams))}
      />
    </Container>
  );
}
