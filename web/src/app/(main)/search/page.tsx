import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { BillSearchForm } from "@/features/bills/client/components/bill-search-form";
import { CompactBillCard } from "@/features/bills/client/components/bill-list/compact-bill-card";
import { searchPublishedBills } from "@/features/bills/server/loaders/search-published-bills";
import { normalizeSearchQuery } from "@/features/bills/shared/utils/search-query";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { routes } from "@/lib/routes";

type Props = {
  searchParams: Promise<{ q?: string | string[] }>;
};

async function readQuery(searchParams: Props["searchParams"]) {
  const { q } = await searchParams;
  return normalizeSearchQuery(Array.isArray(q) ? q[0] : q);
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const q = await readQuery(searchParams);
  return {
    title: q
      ? `「${q}」の議案 | ${siteConfig.siteName}`
      : `議案を探す | ${siteConfig.siteName}`,
    // 検索結果のページは検索エンジンに載せない
    ...(q ? { robots: { index: false } } : {}),
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const q = await readQuery(searchParams);
  const [result, sessions] = await Promise.all([
    q ? searchPublishedBills(q) : null,
    getAllCouncilSessions(),
  ]);
  const sessionNameById = new Map(sessions.map((s) => [s.id, s.name]));

  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <div className="flex flex-col gap-6">
        <h1 className="text-[22px] font-bold text-black leading-[1.48]">
          議案を探す
        </h1>

        <BillSearchForm defaultValue={q ?? ""} />

        {q && result && result.total === 0 && (
          <p className="py-6 text-base">
            {`「${q}」が入った議案はありませんでした。ほかの言葉でも探してみてください。`}
          </p>
        )}

        {q && result && result.total > 0 && (
          <div className="flex flex-col gap-4">
            <p className="text-lg font-bold">
              {`「${q}」の議案 ${result.total.toLocaleString()}件`}
            </p>
            {result.total > result.bills.length && (
              <p className="text-sm text-mirai-text">
                {`新しい順に ${result.bills.length}件を出しています。言葉を足すと絞れます（例：保育 料金）`}
              </p>
            )}
            <ul className="flex flex-col gap-5">
              {result.bills.map((bill) => (
                <li key={bill.id} className="flex flex-col gap-1">
                  {bill.council_session_id &&
                    sessionNameById.has(bill.council_session_id) && (
                      <p className="text-sm font-bold text-mirai-text">
                        {sessionNameById.get(bill.council_session_id)}
                      </p>
                    )}
                  <Link href={routes.billDetail(bill.id)}>
                    <CompactBillCard bill={bill} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Container>
  );
}
