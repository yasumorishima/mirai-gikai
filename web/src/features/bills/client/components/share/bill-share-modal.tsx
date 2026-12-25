"use client";

import Image from "next/image";
import { useRef } from "react";
import { PRESS_CLASS } from "@/components/press-style";
import { ShareUrlButton } from "@/components/share/share-url-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  shareNative,
  shareOnFacebook,
  shareOnLine,
  shareOnThreads,
  shareOnTwitter,
} from "@/features/bills/client/utils/share-handlers";

interface BillShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareMessage: string;
  shareUrl: string;
  thumbnailUrl?: string | null;
}

/** 「このページを人に教える」の送り方を選ぶ小窓 */
export function BillShareModal({
  isOpen,
  onClose,
  shareMessage,
  shareUrl,
  thumbnailUrl,
}: BillShareModalProps) {
  const opener = useRef<Element | null>(null);

  // 共有ボタンの設定
  const shareButtons = [
    {
      name: "LINE",
      iconPath: "/icons/sns/icon_line.png",
      onClick: () => shareOnLine(shareMessage, shareUrl),
      className: "md:hidden",
    },
    {
      name: "X",
      iconPath: "/icons/sns/icon_x.png",
      onClick: () => shareOnTwitter(shareMessage, shareUrl),
    },
    {
      name: "Facebook",
      iconPath: "/icons/sns/icon_facebook.png",
      onClick: () => shareOnFacebook(shareUrl),
    },
    {
      name: "Threads",
      iconPath: "/icons/sns/icon_threads.png",
      onClick: () => shareOnThreads(shareMessage, shareUrl),
      className: "md:hidden",
    },
    // 端末の共有の機能が無いブラウザでは、押しても何も起きないので出さない
    ...(typeof navigator !== "undefined" && "share" in navigator
      ? [
          {
            name: "ほかのアプリ",
            iconPath: "/icons/share-general.png",
            onClick: () => shareNative(shareMessage, shareUrl),
            className: "md:hidden",
          },
        ]
      : []),
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        // 閉じたら、開いたボタンに戻す（DialogTrigger を使っていないので自分で覚える）
        onOpenAutoFocus={() => {
          opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (opener.current instanceof HTMLElement) opener.current.focus();
        }}
        className="flex max-h-[90dvh] w-[370px] flex-col items-center gap-4 overflow-y-auto wrap-anywhere"
      >
        <DialogTitle className="w-full text-center text-xl font-bold leading-normal">
          このページを人に教える
        </DialogTitle>

        {/* サムネイル画像エリア */}
        {thumbnailUrl && (
          <div className="relative h-[180px] w-full shrink-0 overflow-hidden rounded-md">
            <Image
              src={thumbnailUrl}
              alt="記事のサムネイル"
              fill
              className="object-cover"
            />
          </div>
        )}

        <div className="flex w-full flex-col items-center gap-3">
          <p className="text-center text-base font-bold">
            送り方を選んでください
          </p>
          <div className="flex flex-wrap items-start justify-center gap-2">
            {shareButtons.map((button) => (
              <Button
                key={button.name}
                variant="ghost"
                onClick={button.onClick}
                className={`h-auto w-24 max-w-full whitespace-normal flex-col gap-1 rounded-xl px-1 py-2 text-xs ${button.className ?? ""}`}
              >
                {/* 名前はすぐ下に出すので、絵は読み上げない */}
                <Image
                  src={button.iconPath}
                  alt=""
                  width={48}
                  height={48}
                  className="size-12 rounded-full dark:ring-1 dark:ring-mirai-border-muted"
                />
                <span>{button.name}</span>
              </Button>
            ))}
          </div>
          <ShareUrlButton url={shareUrl} />
        </div>

        <DialogClose
          className={`w-full rounded-full px-6 py-3 text-base font-bold ${PRESS_CLASS}`}
        >
          このまま閉じる
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
