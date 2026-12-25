"use client";

import { ArrowRight, Bookmark, Search, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import type { SavedBill } from "../../shared/utils/saved-bills";
import { useSavedBills } from "../hooks/use-saved-bills";

/** しおりをはさんだ議案の一覧（新しくはさんだものが先） */
export function SavedBillList() {
  const { bills, toggle } = useSavedBills();
  const count = useRef<HTMLParagraphElement>(null);
  // ブラウザの中を読むまでは、何も無いとは言わない
  if (!bills) return <div className="min-h-40" />;
  return (
    <div className="flex flex-col gap-4">
      <p
        // 外したあと、キーボードの位置をここへ移す（押したボタンが無くなるため）
        ref={count}
        key={bills.length}
        tabIndex={-1}
        role="status"
        className="text-lg font-bold outline-hidden"
      >
        {bills.length > 0
          ? `${bills.length}件あります`
          : "まだ、しおりをはさんだ議案はありません。"}
      </p>
      {bills.length === 0 && (
        <>
          <p className="flex items-center gap-2 rounded-2xl border border-mirai-panel bg-white p-4 leading-relaxed">
            <Bookmark
              className="size-6 shrink-0 text-primary-accent"
              aria-hidden
            />
            <span>
              議案のページの「しおりをはさむ」を押すと、ここに並びます。
            </span>
          </p>
          <Link
            href={routes.search()}
            className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
          >
            <IconLabel icon={Search}>議案を探す</IconLabel>
            <ArrowRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        </>
      )}
      {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
      <div role="list" className="flex flex-col gap-3">
        {bills.map((bill) => (
          <div
            role="listitem"
            key={bill.id}
            className="flex flex-col gap-1 rounded-2xl border border-mirai-panel bg-white p-3"
          >
            <BillRowLink bill={bill} />
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 self-end gap-1 text-sm"
              onClick={() => {
                toggle(bill);
                requestAnimationFrame(() => count.current?.focus());
              }}
            >
              <X className="size-4" aria-hidden />
              <span>しおりを外す</span>
              <span className="sr-only">：{bill.title}</span>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 議案へ行く 1 行（最近見た議案でも使う） */
export function BillRowLink({ bill }: { bill: SavedBill }) {
  return (
    <Link
      href={routes.billDetail(bill.id)}
      className={`flex min-h-12 items-center justify-between gap-2 rounded-xl px-3 py-2 ${PRESS_CLASS}`}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-bold leading-relaxed">{bill.title}</span>
        {bill.session && <span className="text-sm">{bill.session}</span>}
      </span>
      <ArrowRight className="size-5 shrink-0 text-primary-accent" aria-hidden />
    </Link>
  );
}
