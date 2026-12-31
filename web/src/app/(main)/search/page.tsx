import type { Metadata } from "next";
import { PageBody } from "@/components/layouts/page-body";
import { siteConfig } from "@/config/site.config";
import { BillSearch } from "@/features/bills/server/components/bill-search";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import {
  readBillFilters,
  type SearchParams,
} from "@/features/bills/server/loaders/read-bill-filters";
import {
  countBills,
  findBills,
} from "@/features/bills/server/loaders/search-published-bills";
import {
  filterHeading,
  isIndexable,
} from "@/features/bills/shared/utils/bill-filters";
import { parseSearchPage } from "@/features/bills/shared/utils/search-page";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

// ためずに、開くたびに作る（条件や今日の日付で中身が変わる）
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<SearchParams> };

async function readParams(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const page = Array.isArray(params.page) ? params.page[0] : params.page;
  return {
    read: await readBillFilters(params),
    page: parseSearchPage(page),
  };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { read, page } = await readParams(searchParams);
  const { filters } = read;
  const heading = filterHeading(filters, read);
  if (!heading) {
    return pageMetadata({
      title: "議案を探す",
      description: `${siteConfig.councilName}に出された議案を、言葉・年・テーマ・区・種類で探せます。`,
      path: routes.search(),
    });
  }
  // 2 ページ目からは、題でも何ページ目かが分かるようにする
  const shownPage = page > 1 ? (await findBills(filters, page)).range.page : 1;
  // 組み合わせは数がとても多いので、また 0 件のページは中身が無いので、検索エンジンに載せない
  const indexed = isIndexable(filters) && (await countBills(filters)) > 0;
  return {
    ...pageMetadata({
      title: `${heading}${shownPage > 1 ? `（${shownPage}ページ目）` : ""}`,
      description: `${siteConfig.councilName}に出された議案のうち、${heading}の一覧です。やさしい言葉の説明つき。`,
      path: `${routes.searchBy(filters)}${shownPage > 1 ? `&page=${shownPage}` : ""}`,
    }),
    ...(indexed ? {} : { robots: { index: false } }),
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const { read, page } = await readParams(searchParams);
  const { filters } = read;
  const heading = filterHeading(filters, read);
  return (
    <PageBody
      wide
      end={
        // 探した物を、そのまま人に送れるようにする（何も見つからないときは出さない）
        heading &&
        (await countBills(filters)) > 0 && (
          <PageShare
            message={`横浜市会：${heading}`}
            path={routes.searchBy(filters)}
          />
        )
      }
    >
      <BillSearch read={read} page={page} />
    </PageBody>
  );
}
