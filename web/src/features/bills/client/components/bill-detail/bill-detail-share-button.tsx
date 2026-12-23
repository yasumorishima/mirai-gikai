"use client";

import { Share } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BillShareModal } from "../share/bill-share-modal";

interface BillDetailShareButtonProps {
  shareMessage: string;
  shareUrl: string;
  thumbnailUrl?: string | null;
}

export function BillDetailShareButton({
  shareMessage,
  shareUrl,
  thumbnailUrl,
}: BillDetailShareButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsModalOpen(true)}
        className="min-h-11 gap-1 text-sm"
      >
        <Share className="size-4" aria-hidden="true" />
        人に教える
      </Button>

      <BillShareModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        shareMessage={shareMessage}
        shareUrl={shareUrl}
        thumbnailUrl={thumbnailUrl}
      />
    </>
  );
}
