import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { BillSearchForm } from "@/features/bills/client/components/bill-search-form";
import { ThemeChipNav } from "@/features/bills/client/components/theme-chip-nav";
import { PhrasedCompactBillCard } from "@/features/bills/server/components/phrased-compact-bill-card";
import { getThemeChips } from "@/features/bills/server/loaders/get-theme-chips";
import {
  listPublishedBillsByTag,
  searchPublishedBills,
} from "@/features/bills/server/loaders/search-published-bills";
import { groupConsecutiveBySession } from "@/features/bills/shared/utils/group-by-session";
import { normalizeSearchQuery } from "@/features/bills/shared/utils/search-query";
import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { routes } from "@/lib/routes";

type Props = {
  searchParams: Promise<{
    q?: string | string[];
    tag?: string | string[];
  }>;
};

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

/**
 * 言葉（q）があれば言葉で、無ければテーマ（tag）で探す。
 * テーマはボタンに出ているものだけを受け付ける（知らない id は DB に問い合わせない）。
 */
async function readParams(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const q = normalizeSearchQuery(first(params.q));
  const chips = await getThemeChips();
  const tagId = first(params.tag);
  const theme = q ? undefined : chips.find((c) => c.id === tagId);
  return { q, theme, chips };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { q, theme } = await readParams(searchParams);
  if (q) {
    return {
      title: `「${q}」の議案 | ${siteConfig.siteName}`,
      // 検索結果のページは検索エンジンに載せない
      robots: { index: false },
    };
  }
  return {
    title: theme
      ? `テーマ「${splitThemeLabel(theme.label).text}」の議案 | ${siteConfig.siteName}`
      : `議案を探す | ${siteConfig.siteName}`,
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const { q, theme, chips } = await readParams(searchParams);
  const [result, sessions] = await Promise.all([
    q
      ? searchPublishedBills(q)
      : theme
        ? listPublishedBillsByTag(theme.id)
        : null,
    getAllCouncilSessions(),
  ]);
  const sessionNameById = new Map(sessions.map((s) => [s.id, s.name]));
  const heading = q
    ? `「${q}」の議案`
    : theme
      ? `「${splitThemeLabel(theme.label).text}」の議案`
      : "";

  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <div className="flex flex-col gap-6">
        <h1 className="text-[1.375rem] font-bold text-black leading-[1.48]">
          議案を探す
        </h1>

        <div className="flex flex-col gap-5 rounded-2xl bg-white p-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-bold">言葉で探す</h2>
            <BillSearchForm defaultValue={q ?? ""} />
          </div>
          <ThemeChipNav
            chips={chips}
            activeTagId={theme?.id}
            // 結果を出しているときは畳み、結果を先に見せる
            collapsed={Boolean(result)}
            heading={result ? "ほかのテーマで探す" : "テーマで探す"}
          />
        </div>

        {result && result.total === 0 && (
          <p className="py-6 text-base">
            {q
              ? `「${q}」が入った議案はありませんでした。ほかの言葉でも探してみてください。`
              : "このテーマの議案は、まだありません。"}
          </p>
        )}

        {result && result.total > 0 && (
          <div className="flex flex-col gap-4">
            <p className="text-lg font-bold">
              {`${heading} ${result.total.toLocaleString()}件`}
            </p>
            {theme && (
              <p className="text-sm text-mirai-text">
                要約ができた議案だけを、新しい定例会から出しています。
              </p>
            )}
            {result.total > result.bills.length && (
              <p className="text-sm text-mirai-text">
                {q
                  ? `新しい順に ${result.bills.length}件を出しています。言葉を足すと絞れます（例：保育 料金）`
                  : `新しい順に ${result.bills.length}件を出しています。それより前の議案は、定例会ごとの議案の一覧でテーマを選ぶと見られます。`}
              </p>
            )}
            {groupConsecutiveBySession(result.bills).map((group) => (
              <section
                key={`${group.sessionId}-${group.bills[0].id}`}
                className="flex flex-col gap-2"
              >
                {group.sessionId && sessionNameById.has(group.sessionId) && (
                  <h2 className="text-base font-bold text-mirai-text">
                    {sessionNameById.get(group.sessionId)}
                  </h2>
                )}
                <ul className="flex flex-col gap-3">
                  {group.bills.map((bill) => (
                    <li key={bill.id}>
                      <Link href={routes.billDetail(bill.id)}>
                        <PhrasedCompactBillCard bill={bill} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
