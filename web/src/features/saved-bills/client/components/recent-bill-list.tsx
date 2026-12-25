"use client";

import { History, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { IconLabel } from "@/components/icon-label";
import { Button } from "@/components/ui/button";
import { useRecentBills } from "../hooks/use-saved-bills";
import { BillRowLink } from "./saved-bill-list";

/** 最近見た議案（新しく見たものが先）。1 件も無ければ出さない */
export function RecentBillList() {
  const { bills, clear } = useRecentBills();
  const [cleared, setCleared] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  const hasBills = bills !== undefined && bills.length > 0;
  return (
    <>
      {hasBills && (
        <section
          aria-labelledby="recent-bills"
          className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
        >
          <h2 id="recent-bills" className="text-lg font-bold">
            <IconLabel icon={History}>最近見た議案</IconLabel>
          </h2>
          {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
          <div role="list" className="flex flex-col gap-2">
            {bills.map((bill) => (
              <div role="listitem" key={bill.id}>
                <BillRowLink bill={bill} />
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 self-end gap-1 text-sm"
            onClick={() => {
              setCleared(clear());
              // 押したボタンが無くなるので、キーボードの位置を移す
              requestAnimationFrame(() => status.current?.focus());
            }}
          >
            <Trash2 className="size-4" aria-hidden />
            <span>最近見た議案を消す</span>
          </Button>
        </section>
      )}
      <p
        ref={status}
        key={String(cleared && !hasBills)}
        role="status"
        tabIndex={-1}
        className="outline-hidden empty:hidden"
      >
        {cleared && !hasBills && "最近見た議案を消しました。"}
      </p>
    </>
  );
}
