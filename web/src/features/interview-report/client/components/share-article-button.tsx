"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ReportShareModal } from "@/features/report-reaction/client/components/report-share-modal";

interface ShareArticleButtonProps {
  billName: string;
  shareUrl: string;
  ogImageUrl: string;
  shareMessage?: string | null;
}

export function ShareArticleButton({
  billName,
  shareUrl,
  ogImageUrl,
  shareMessage,
}: ShareArticleButtonProps) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        onClick={() => setIsShareModalOpen(true)}
        className="w-full h-auto min-h-13 whitespace-normal text-center text-base"
      >
        <Upload className="w-5 h-5" />
        <span>
          <span className="inline-block">このページを人に教える</span>
          <span className="inline-block">（LINE・X など）</span>
        </span>
      </Button>
      <ReportShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        billName={billName}
        shareUrl={shareUrl}
        ogImageUrl={ogImageUrl}
        shareMessage={shareMessage}
      />
    </>
  );
}
