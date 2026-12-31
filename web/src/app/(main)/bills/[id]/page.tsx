import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { BillPage } from "@/features/bills/server/components/bill-detail/bill-page";
import { getBillByIdInPlainWords } from "@/features/bills/server/loaders/get-bill-by-id";
import { billPageTexts } from "@/features/bills/shared/utils/bill-page-texts";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { env } from "@/lib/env";
import { retrySoon } from "@/lib/refresh-at-midnight";
import { routes } from "@/lib/routes";
import { FEED_ALTERNATES } from "@/lib/seo/page-metadata";

interface BillDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

// 7 日ためる（DATA_CACHE_SECONDS と同じ。ここは数字で書く決まり）。
// 議案を取り込んだときは /api/revalidate が、公開し直したときは Vercel が、すぐに捨てる
export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: BillDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const [bill, sessions] = await Promise.all([
    getBillByIdInPlainWords(id),
    // 定例会の名前は添えるだけなので、読めなくてもページは出す
    getAllCouncilSessions().catch(async () => {
      await retrySoon();
      return [];
    }),
  ]);

  if (!bill) {
    return {
      title: `議案が見つかりません | ${siteConfig.siteName}`,
    };
  }

  const { shareTitle, pageTitle, shareDescription, pageDescription } =
    billPageTexts(
      bill,
      sessions.find((s) => s.id === bill.council_session_id)?.name
    );
  const defaultOgpUrl = new URL("/ogp.jpg", env.webUrl).toString();

  // シェア用OGP画像（share_thumbnail_url > thumbnail_url > デフォルト）
  // ページ表示用のthumbnail_urlとは別に、SNSシェア用の画像を優先
  const shareImageUrl =
    bill.share_thumbnail_url || bill.thumbnail_url || defaultOgpUrl;

  return {
    title: `${pageTitle} | ${siteConfig.siteName}`,
    description: pageDescription,
    alternates: {
      canonical: routes.billDetail(bill.id),
      types: FEED_ALTERNATES,
    },
    openGraph: {
      siteName: siteConfig.siteName,
      url: routes.billDetail(bill.id),
      title: shareTitle,
      description: shareDescription,
      type: "article",
      publishedTime: bill.published_at ?? undefined,
      modifiedTime: bill.updated_at,
      images: [
        {
          url: shareImageUrl,
          alt: `${shareTitle} のOGPイメージ`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: shareDescription,
      images: [shareImageUrl],
    },
  };
}

export default async function BillDetailPage({ params }: BillDetailPageProps) {
  return <BillPage id={(await params).id} level="normal" />;
}
