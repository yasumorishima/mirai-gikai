"use client";

import { MoveHorizontal } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * 本文の表の入れ物。幅に入りきらない表だけ、横に送れることを知らせ、
 * キーボードでも送れるようにする（入りきる表では Tab で止まらない）。
 */
export function TableScroll({
  wide = false,
  children,
}: {
  /** 列が多い表。スマホではほぼ入りきらない */
  wide?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // null は、まだ幅を測っていないとき
  const [canScroll, setCanScroll] = useState<boolean | null>(null);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const update = () => setCanScroll(box.scrollWidth > box.clientWidth + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    // ふりがなや文字の大きさで、表の幅だけが変わることもある
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mb-4">
      {/* ふりがなが中の文を書き換えるので、要素は消さずに隠すだけにする。
          測る前でもスマホの広い表では出しておき、下の文がずれないようにする */}
      <div
        hidden={!(canScroll ?? wide)}
        data-read-aloud-skip
        className={cn(
          "mb-2 text-sm text-mirai-text-muted print:hidden",
          canScroll === null && "sm:hidden"
        )}
      >
        <MoveHorizontal
          aria-hidden="true"
          className="mr-1 inline-block size-4 align-text-bottom"
        />
        <span>表は横に動かせます</span>
      </div>
      {/* relative：読み上げ用の見えない文字が、表の外にはみ出してページが横に動くのを防ぐ */}
      <div
        ref={ref}
        className="relative overflow-x-auto print:overflow-visible"
        {...(canScroll && {
          role: "group",
          "aria-label": "横に動かせる表",
          tabIndex: 0,
        })}
      >
        {children}
      </div>
    </div>
  );
}
