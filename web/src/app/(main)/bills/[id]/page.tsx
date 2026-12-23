import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site.config";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillDetailLayout } from "@/features/bills/server/components/bill-detail/bill-detail-layout";
import {
  getBillById,
  getBillByIdInPlainWords,
} from "@/features/bills/server/loaders/get-bill-by-id";
import { billPageTexts } from "@/features/bills/shared/utils/bill-page-texts";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";
import { FEED_ALTERNATES } from "@/lib/seo/page-metadata";

interface BillDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({
  params,
}: BillDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const [bill, sessions] = await Promise.all([
    getBillByIdInPlainWords(id),
    // 定例会の名前は添えるだけなので、読めなくてもページは出す
    getAllCouncilSessions().catch(() => []),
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
  const { id } = await params;
  const [billWithContent, currentDifficulty] = await Promise.all([
    getBillById(id),
    getDifficultyLevel(),
  ]);

  if (!billWithContent) {
    notFound();
  }

  return (
    <BillDetailLayout
      bill={billWithContent}
      currentDifficulty={currentDifficulty}
    />
  );
}
