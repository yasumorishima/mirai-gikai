"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { keepCurrentVisible } from "./keep-current-visible";

/**
 * 幅の広い画面では、本文の右の空いた所に移り、ページを送っても見えたままの欄。
 * 狭い画面では、書いた場所にそのまま出る（同じ物を 2 つ置かないので、読み上げも 1 回）。
 * 幅は、文字を大きくしても画面の外に出ないように、本文（700px）の横に残る分までにする。
 * 位置は MainLayout（relative）を基準にする（フッターまで送っても見えたまま）。間に relative の要素を挟まないこと。
 */
export function SideRail({
  children,
  className,
}: {
  children: ReactNode;
  /** 狭い画面のときの余白など */
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // 低い画面で、いま見ている物が欄の下に隠れたままにならないように
  useEffect(() => keepCurrentVisible(ref.current), []);

  return (
    <div
      className={cn(
        "wide:absolute wide:inset-y-0 wide:left-full wide:ml-6 wide:my-0 wide:w-[min(14rem,calc((100vw-700px)/2-44px))]",
        className
      )}
    >
      {/* 画面より長いときは、欄の中を送れるように。端の余白は、フォーカスの枠が切れないため */}
      <div
        ref={ref}
        data-side-rail
        className="wide:@container wide:sticky wide:top-24 wide:max-h-[calc(100dvh-7rem)] wide:overflow-y-auto wide:p-1"
      >
        {children}
      </div>
    </div>
  );
}
