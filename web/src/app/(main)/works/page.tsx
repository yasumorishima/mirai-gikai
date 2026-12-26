import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { getWards } from "@/features/bills/server/loaders/get-bill-wards";
import { findWard } from "@/features/bills/shared/utils/bill-wards";
import { normalizeSearchQuery } from "@/features/bills/shared/utils/search-query";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { CityWorks } from "@/features/works/server/components/city-works";
import { getWorks } from "@/features/works/server/loaders/get-works";
import {
  pickWorkKind,
  workKindLabel,
} from "@/features/works/shared/utils/works-view";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Value = string | string[] | undefined;
type Props = {
  searchParams: Promise<{ kind?: Value; ward?: Value; q?: Value }>;
};

const first = (value: Value) => (Array.isArray(value) ? value[0] : value);

/** 言葉・区・種類の順に見て、1 つだけ使う */
async function readParams(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const query = normalizeSearchQuery(first(params.q)) ?? "";
  const ward = query ? undefined : findWard(getWards(), first(params.ward));
  const kind =
    query || ward ? undefined : pickWorkKind(getWorks(), first(params.kind));
  return { query, ward, kind };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { ward, kind } = await readParams(searchParams);
  const what = ward ?? (kind && workKindLabel(kind));
  return pageMetadata({
    title: `市の工事${what ? `（${what}）` : ""}`,
    description: `${siteConfig.councilName}で契約を決めた大きな工事を、いまの金額と、いつまでかの一覧で見られます。`,
    path: ward ? routes.worksOfWard(ward) : routes.works(kind),
  });
}

export default async function Page({ searchParams }: Props) {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CityWorks
        works={getWorks()}
        {...(await readParams(searchParams))}
        today={todayInJapan()}
      />
    </Container>
  );
}
