import type { Metadata } from "next";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { CityMoney } from "@/features/money/server/components/city-money";
import { getBudgets } from "@/features/money/server/loaders/get-budgets";
import {
  fiscalYearName,
  pickBudget,
} from "@/features/money/shared/utils/budget-view";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = { searchParams: Promise<{ year?: string | string[] }> };

async function readBudget(searchParams: Props["searchParams"]) {
  const { year } = await searchParams;
  return pickBudget(getBudgets(), Array.isArray(year) ? year[0] : year);
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { fiscalYear } = await readBudget(searchParams);
  const isNewest =
    fiscalYear === pickBudget(getBudgets(), undefined).fiscalYear;
  return pageMetadata({
    title: `市のお金（${fiscalYearName(fiscalYear)}の予算）`,
    description: `${siteConfig.cityName}の${fiscalYearName(fiscalYear)}の予算を、何に使うか・どこから入るかの図で見られます。`,
    path: routes.money(isNewest ? undefined : fiscalYear),
  });
}

export default async function Page({ searchParams }: Props) {
  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <CityMoney
        budget={await readBudget(searchParams)}
        budgets={getBudgets()}
      />
    </Container>
  );
}
