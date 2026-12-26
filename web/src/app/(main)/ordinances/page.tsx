import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { normalizeSearchQuery } from "@/features/bills/shared/utils/search-query";
import {
  OrdinanceList,
  yearsOf,
} from "@/features/ordinances/server/components/ordinance-list";
import { OrdinanceTimeline } from "@/features/ordinances/server/components/ordinance-timeline";
import { getOrdinances } from "@/features/ordinances/server/loaders/get-ordinances";
import { pickOrdinanceAction } from "@/features/ordinances/shared/utils/ordinance-view";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Value = string | string[] | undefined;
type Props = {
  searchParams: Promise<{
    name?: Value;
    tag?: Value;
    action?: Value;
    q?: Value;
  }>;
};

// 議案の数を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

const first = (value: Value) => (Array.isArray(value) ? value[0] : value);

/** 住所の name の条例（前の名前でもよい）。知らない名前なら一覧を出す */
async function readOrdinance(searchParams: Props["searchParams"]) {
  const name = first((await searchParams).name)?.normalize("NFKC");
  return name
    ? (await getOrdinances()).find(
        (o) => o.name === name || o.formerNames.includes(name)
      )
    : undefined;
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const ordinance = await readOrdinance(searchParams);
  return pageMetadata(
    ordinance
      ? {
          title: `${ordinance.name}の議案（年の順）`,
          description: `「${ordinance.name}」について${siteConfig.councilName}に出された議案${ordinance.bills.length}件を、年の順に見られます。`,
          path: routes.ordinance(ordinance.name),
        }
      : {
          title: "条例（市のきまり）",
          description: `${siteConfig.councilName}で議案になった条例の一覧です。いつ、何が変わったかを年の順に見られます。`,
          path: routes.ordinances(),
        }
  );
}

export default async function Page({ searchParams }: Props) {
  const ordinance = await readOrdinance(searchParams);
  const { tag, action, q } = await searchParams;
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      {ordinance ? (
        <OrdinanceTimeline
          ordinance={ordinance}
          years={yearsOf(await getOrdinances())}
        />
      ) : (
        <OrdinanceList
          tag={first(tag)}
          action={pickOrdinanceAction(first(action))}
          query={normalizeSearchQuery(first(q)) ?? ""}
        />
      )}
    </Container>
  );
}
