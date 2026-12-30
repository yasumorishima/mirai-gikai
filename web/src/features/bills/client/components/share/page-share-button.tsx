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
  compact = false,
}: {
  shareMessage: string;
  shareUrl: string;
  thumbnailUrl?: string | null;
  /** ほかのボタンと 1 段に並べるとき。短い言葉にし、欄の幅いっぱいにする */
  compact?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="default"
        onClick={() => setIsOpen(true)}
        className={`h-auto whitespace-normal rounded-full text-center text-base font-bold print:hidden ${compact ? "min-h-12 w-full px-2 py-2.5" : "px-6 py-3"}`}
      >
        <Share className="size-6 shrink-0" aria-hidden="true" />
        <span>
          {compact ? (
            "人に教える"
          ) : (
            <>
              <span className="inline-block">このページを人に教える</span>
              <span className="inline-block">（LINE・X など）</span>
            </>
          )}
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
