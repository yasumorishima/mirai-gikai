"use client";

import { Check, Copy } from "lucide-react";
import { type MouseEvent, useState } from "react";
import { Button } from "@/components/ui/button";

interface ShareUrlButtonProps {
  url: string;
  className?: string;
}

/** コピーできたら true。新しいやり方が使えないブラウザでは、place に置いた欄から写す */
async function copyText(text: string, place: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 小窓の外（body）に置くと、小窓が選択を取り戻してしまい、写らないのに成功と返る
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    area.className = "sr-only";
    place.appendChild(area);
    area.select();
    const copied =
      document.activeElement === area && document.execCommand("copy");
    area.remove();
    return copied;
  }
}

export function ShareUrlButton({ url, className }: ShareUrlButtonProps) {
  const [result, setResult] = useState<"copied" | "failed">();

  const handleCopy = async (e: MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const copied = await copyText(url, button.parentElement ?? document.body);
    button.focus();
    setResult(copied ? "copied" : "failed");
    if (copied) setTimeout(() => setResult(undefined), 2000);
  };

  const Icon = result === "copied" ? Check : Copy;
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Button
        onClick={handleCopy}
        variant="outline"
        className={`h-auto min-h-11 max-w-full whitespace-normal text-base ${className ?? ""}`}
      >
        <Icon aria-hidden="true" />
        <span>
          {result === "copied" ? "コピーしました" : "アドレスをコピー"}
        </span>
      </Button>
      {/* ボタンの中に置くと、ボタンの名前が読まれなくなる */}
      <div role="status" className="w-full text-sm">
        {result === "copied" && <span className="sr-only">コピーしました</span>}
        {result === "failed" && (
          <p>
            コピーできませんでした。次のアドレスを長押しして写してください。
            <span className="block break-all select-all">{url}</span>
          </p>
        )}
      </div>
    </div>
  );
}
