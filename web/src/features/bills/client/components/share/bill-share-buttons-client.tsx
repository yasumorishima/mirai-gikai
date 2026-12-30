"use client";

import { OctagonAlert } from "lucide-react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { PageShareButton } from "./page-share-button";

interface BillShareButtonsClientProps {
  billId: string;
  shareMessage: string;
  shareUrl: string;
  thumbnailUrl?: string | null;
}

export function BillShareButtonsClient({
  billId,
  shareMessage,
  shareUrl,
  thumbnailUrl,
}: BillShareButtonsClientProps) {
  // 報告フォームが未設定の場合はボタンを出さない（本家フォームへの誤誘導を防ぐ）
  const reportUrl: string = siteConfig.externalLinks.report;
  // このサイトのフォームなら、どの議案かを引き継ぐ（同じタブで開く。ブラウザの「戻る」で議案に戻れる）
  const isOwnForm = reportUrl === routes.contact();

  const reportLabel = (
    <>
      <OctagonAlert className="size-6 shrink-0" aria-hidden="true" />
      <span>
        <span className="inline-block">このサイトの誤りを</span>
        <span className="inline-block">運営者に知らせる</span>
      </span>
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <PageShareButton
        shareMessage={shareMessage}
        shareUrl={shareUrl}
        thumbnailUrl={thumbnailUrl}
      />
      {reportUrl && (
        <Button
          variant="outline"
          asChild
          className="rounded-full px-6 py-3 h-auto whitespace-normal text-center font-bold text-base"
        >
          {isOwnForm ? (
            <Link
              href={routes.contactAboutBill(billId)}
              rel={crawlRel(routes.contactAboutBill(billId))}
            >
              {reportLabel}
            </Link>
          ) : (
            <a href={reportUrl} target="_blank" rel="noopener noreferrer">
              {reportLabel}
              <NewTabNote />
            </a>
          )}
        </Button>
      )}
      {reportUrl && (
        <p className="text-center text-sm text-mirai-text print:hidden">
          横浜市会や市役所への連絡ではありません
        </p>
      )}
    </div>
  );
}
