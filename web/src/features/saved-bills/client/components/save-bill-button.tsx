"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import type { SavedBill } from "../../shared/utils/saved-bills";
import { useSavedBills } from "../hooks/use-saved-bills";

/** 議案にしおりをはさむボタン。はさんだら、すぐ横に一覧への行き先を出す */
export function SaveBillButton({ bill }: { bill: SavedBill }) {
  const { bills, toggle } = useSavedBills();
  const [failed, setFailed] = useState(false);
  const saved = bills?.some((b) => b.id === bill.id) ?? false;
  const Icon = saved ? BookmarkCheck : Bookmark;
  const label = saved ? "しおりを外す" : "しおりをはさむ";
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setFailed(!toggle(bill))}
        className="min-h-11 gap-1 text-sm"
      >
        <Icon className="size-4" aria-hidden="true" />
        {/* ふりがなが付いた文字は React が書き換えられないので、変わったら作り直す */}
        <span key={label}>{label}</span>
      </Button>
      {/* span にすると、ふりがなが中のリンクごと書き換え、外すときにページが落ちる */}
      <div role="status" className="contents print:hidden">
        {failed ? (
          <span key="failed" className="text-sm">
            このブラウザでは、しおりを残せませんでした。
          </span>
        ) : (
          saved && (
            <Link
              key="saved"
              href={routes.savedBills()}
              className="inline-flex min-h-11 items-center px-1 text-sm font-bold text-primary-accent underline underline-offset-4"
            >
              しおりの一覧を見る
            </Link>
          )
        )}
      </div>
    </>
  );
}
