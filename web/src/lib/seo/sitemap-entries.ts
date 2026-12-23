import type { MetadataRoute } from "next";
import { routes } from "@/lib/routes";

type SitemapBill = {
  id: string;
  updated_at: string;
  council_session_id: string | null;
};

type SitemapSession = {
  id: string;
  slug: string | null;
};

/**
 * サイトマップの中身を作る。
 *
 * - URL は本番のアドレス（baseUrl）で書く。デプロイごとのアドレス（VERCEL_URL）は
 *   検索に載せたくないので使わない
 * - 定例会の議案一覧は、公開した議案がある回だけ載せる
 *   （要約をまだ作っていない回は、中身の少ないページになるため）
 */
export function buildSitemapEntries(
  baseUrl: string,
  {
    bills,
    sessions,
    pages = [],
  }: {
    bills: SitemapBill[];
    sessions: SitemapSession[];
    /** そのほかに載せるページ（/ から始まるアドレス） */
    pages?: string[];
  },
  now: Date
): MetadataRoute.Sitemap {
  const base = baseUrl.replace(/\/+$/, "");

  const latestBySession = new Map<string, string>();
  for (const bill of bills) {
    if (!bill.council_session_id) continue;
    const prev = latestBySession.get(bill.council_session_id);
    if (!prev || bill.updated_at > prev) {
      latestBySession.set(bill.council_session_id, bill.updated_at);
    }
  }

  const sessionUrls = sessions.flatMap((session) => {
    const latest = latestBySession.get(session.id);
    if (!session.slug || !latest) return [];
    return [
      {
        url: `${base}${routes.sessionBills(session.slug)}`,
        lastModified: new Date(latest),
        changeFrequency: "weekly" as const,
        priority: 0.9,
      },
    ];
  });

  const billUrls = bills.map((bill) => ({
    url: `${base}${routes.billDetail(bill.id)}`,
    lastModified: new Date(bill.updated_at),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [
    {
      url: `${base}${routes.home()}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 1,
    },
    ...pages.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...sessionUrls,
    ...billUrls,
  ];
}
