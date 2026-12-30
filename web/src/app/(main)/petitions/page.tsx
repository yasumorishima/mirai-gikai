import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { PetitionList } from "@/features/petitions/server/components/petition-list";
import { describePetitionFilter } from "@/features/petitions/server/loaders/describe-petition-filter";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Value = string | string[] | undefined;
type Props = {
  searchParams: Promise<{ tag?: Value; result?: Value; year?: Value }>;
};

// 議案の数を DB から読む（ビルドのときには読まない）
export const dynamic = "force-dynamic";

const first = (value: Value) => (Array.isArray(value) ? value[0] : value);

/** 絞った条件を題にも入れる（絞ったことが、読み上げの「ページが変わった」の知らせで伝わる） */
export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { tag, result, year } = await searchParams;
  const what = await describePetitionFilter({
    tag: first(tag),
    result: first(result),
    year: first(year),
  });
  return pageMetadata({
    title: what ? `請願（${what}）` : "請願（市民からのお願い）",
    description: `市民などが${siteConfig.councilName}に出した請願の一覧です。何が求められ、採択・不採択のどちらになったかを見られます。`,
    path: routes.petitions(),
  });
}

export default async function Page({ searchParams }: Props) {
  const { tag, result, year } = await searchParams;
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <PetitionList
        tag={first(tag)}
        result={first(result)}
        year={first(year)}
      />
    </Container>
  );
}
