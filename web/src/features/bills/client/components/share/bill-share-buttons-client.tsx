"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { BillShareModal } from "./bill-share-modal";

interface BillShareButtonsClientProps {
  shareMessage: string;
  shareUrl: string;
  thumbnailUrl?: string | null;
}

export function BillShareButtonsClient({
  shareMessage,
  shareUrl,
  thumbnailUrl,
}: BillShareButtonsClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleShare = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  // 報告フォームが未設定の場合はボタンを出さない（本家フォームへの誤誘導を防ぐ）
  const reportUrl = siteConfig.externalLinks.report;

  const handleReport = () => {
    window.open(reportUrl, "_blank");
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        <Button
          variant="default"
          onClick={handleShare}
          className="rounded-full px-6 py-3 h-auto whitespace-normal text-center font-bold text-base bg-mirai-gradient text-gray-800 hover:opacity-90 border border-gray-800"
        >
          <Image
            src="/icons/ios-share.svg"
            alt=""
            width={28}
            height={28}
            className="shrink-0"
          />
          <span>
            <span className="inline-block">このページを人に教える</span>
            <span className="inline-block">（LINE・X など）</span>
          </span>
        </Button>
        {reportUrl && (
          <Button
            variant="outline"
            onClick={handleReport}
            className="rounded-full px-6 py-3 h-auto whitespace-normal text-center font-bold text-base bg-white text-gray-800 hover:bg-gray-50 border-gray-800"
          >
            <Image
              src="/icons/report-error.svg"
              alt=""
              width={26}
              height={26}
              className="shrink-0"
            />
            <span>
              <span className="inline-block">このサイトの誤りを</span>
              <span className="inline-block">運営者に知らせる</span>
            </span>
          </Button>
        )}
        {reportUrl && (
          <p className="text-center text-sm text-mirai-text">
            横浜市会や市役所への連絡ではありません
          </p>
        )}
      </div>

      {/* 共有モーダル */}
      <BillShareModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        shareMessage={shareMessage}
        shareUrl={shareUrl}
        thumbnailUrl={thumbnailUrl}
      />
    </>
  );
}
