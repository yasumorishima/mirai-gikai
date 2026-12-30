"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";

/** globals.css の wide: と同じ幅 */
const WIDE_QUERY = "(width >= 1240px) and (width >= 77.5em)";

/**
 * SideRail に入れる欄。狭い画面では畳んでおき、本文の横に出る広い画面では開いたままにする。
 * 見た目は globals.css の .rail-fold が初めから開いた形にし、ここでは読み上げとキーボードを合わせる
 */
export function RailFold({
  id,
  heading,
  headingId,
  gist,
  children,
}: {
  /** 開け閉めを覚えておくための名前（FoldMemory） */
  id: string;
  /** 見出し（絵は IconLabel で添える） */
  heading: ReactNode;
  headingId?: string;
  /** 閉じたままでも、中に何があるか分かる一言 */
  gist: string;
  children: ReactNode;
}) {
  const foldRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const wide = window.matchMedia(WIDE_QUERY);
    const sync = () => {
      const summary = summaryRef.current;
      if (!foldRef.current || !summary) return;
      if (wide.matches) {
        foldRef.current.open = true;
        // 押しても畳まないので、キーボードでも止まらない
        summary.tabIndex = -1;
      } else {
        summary.removeAttribute("tabindex");
      }
    };
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, []);

  return (
    <details
      ref={foldRef}
      id={id}
      className="rail-fold rounded-2xl border border-mirai-panel bg-white"
    >
      <summary ref={summaryRef} className={FOLD_SUMMARY_GIST_CLASS}>
        <h2
          id={headingId}
          className="text-lg font-bold text-black wide:text-base"
        >
          {heading}
        </h2>
        <span className="rail-fold-narrow row-span-2">
          <FoldMark />
        </span>
        {/* 言葉が変わったら作り直す（ふりがなの付いた字を書き換えないように） */}
        <span key={gist} className="rail-fold-narrow text-sm text-mirai-text">
          {gist}
        </span>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
