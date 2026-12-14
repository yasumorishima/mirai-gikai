"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";

interface NoticeActionsProps {
  /** 「もう一度開く」を押したときの動き。省略するとページを読み直す */
  onRetry?: () => void;
}

export function NoticeActions({ onRetry }: NoticeActionsProps) {
  return (
    <>
      <Button
        size="lg"
        className="h-12 w-[240px] rounded-full text-base font-bold"
        onClick={onRetry ?? (() => window.location.reload())}
      >
        もう一度開く
      </Button>
      <Button
        asChild
        variant="outline"
        size="lg"
        className="h-12 w-[240px] rounded-full border-mirai-text bg-white text-base font-bold hover:bg-gray-50"
      >
        <Link href={routes.home()}>トップページへ</Link>
      </Button>
    </>
  );
}
