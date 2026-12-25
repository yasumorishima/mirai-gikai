"use client";

import { Share } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BillShareModal } from "./bill-share-modal";

/** 「このページを人に教える」ボタン。押すと送り方（LINE・X など）を選べる */
export function PageShareButton({
  shareMessage,
  shareUrl,
  thumbnailUrl,
}: {
  shareMessage: string;
  shareUrl: string;
  thumbnailUrl?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="default"
        onClick={() => setIsOpen(true)}
        className="rounded-full px-6 py-3 h-auto whitespace-normal text-center font-bold text-base print:hidden"
      >
        <Share className="size-6 shrink-0" aria-hidden="true" />
        <span>
          <span className="inline-block">このページを人に教える</span>
          <span className="inline-block">（LINE・X など）</span>
        </span>
      </Button>
      <BillShareModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        shareMessage={shareMessage}
        shareUrl={shareUrl}
        thumbnailUrl={thumbnailUrl}
      />
    </>
  );
}
