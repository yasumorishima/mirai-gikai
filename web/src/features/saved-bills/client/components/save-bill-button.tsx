"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useState } from "react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import type { SavedBill } from "../../shared/utils/saved-bills";
import { useSavedBills } from "../hooks/use-saved-bills";

/** 議案にしおりをはさむボタン。はさんだら、すぐ近くに一覧への行き先を出す */
export function SaveBillButton({
  bill,
  compact = false,
}: {
  bill: SavedBill;
  /** ほかのボタンと 1 段に並べるとき。短い言葉にし、欄の幅いっぱいにする */
  compact?: boolean;
}) {
  const { bills, toggle } = useSavedBills();
  const [failed, setFailed] = useState(false);
  // 押したあとだけ、読み上げに結果を伝える（ページを開いたときには言わない）
  const [pressed, setPressed] = useState(false);
  const saved = bills?.some((b) => b.id === bill.id) ?? false;
  const Icon = saved ? BookmarkCheck : Bookmark;
  const label = saved ? "しおりを外す" : "しおりをはさむ";
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setFailed(!toggle(bill));
          setPressed(true);
        }}
        className={`gap-1 text-sm ${compact ? "min-h-12 w-full px-1 has-[>svg]:px-1" : "min-h-11"}`}
      >
        <Icon className="size-4" aria-hidden="true" />
        {/* ふりがなが付いた文字は React が書き換えられないので、変わったら作り直す */}
        <span key={label}>
          {compact ? (
            <>
              {saved ? "しおり済み" : "しおり"}
              <span className="sr-only">{saved ? "。外す" : "をはさむ"}</span>
            </>
          ) : (
            label
          )}
        </span>
      </Button>
      {/* span にすると、ふりがなが中のリンクごと書き換え、外すときにページが落ちる */}
      <div role="status" className="contents print:hidden">
        {pressed && !failed && (
          <span key={`done-${saved}`} className="sr-only">
            {saved ? "しおりをはさみました。" : "しおりを外しました。"}
          </span>
        )}
        {failed ? (
          <span key="failed" className="col-span-full text-sm">
            このブラウザでは、しおりを残せませんでした。
          </span>
        ) : (
          saved && (
            <Link
              key="saved"
              href={routes.savedBills()}
              className="col-span-full inline-flex min-h-11 items-center px-1 text-sm font-bold text-primary-accent underline underline-offset-4"
            >
              しおりの一覧を見る
            </Link>
          )
        )}
      </div>
    </>
  );
}
