"use client";

import { List } from "lucide-react";
import { useEffect, useRef } from "react";
import { IconLabel } from "@/components/icon-label";
import { keepCurrentVisible } from "@/components/layouts/keep-current-visible";
import { RailFold } from "@/components/layouts/rail-fold";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import {
  type BillSection,
  contentsGist,
} from "../../../shared/utils/bill-sections";
import { useActiveSection } from "../../hooks/use-active-section";

/**
 * 長い議案ページの、読みたい所へすぐ移るための目次。
 * 狭い画面では、本文の下に畳んでおく。
 * 幅の広い画面では本文の横に出たままになるので（SideRail）、いま読んでいる所に色を付ける。
 */
export function BillContentsNav({ sections }: { sections: BillSection[] }) {
  const { active, press } = useActiveSection(sections.map((s) => s.id));
  const listRef = useRef<HTMLDivElement>(null);

  // 画面が低くて欄の中を送るときは、いま読んでいる所が欄の中で見えるようにする
  useEffect(() => {
    if (active) keepCurrentVisible(listRef.current);
  }, [active]);

  if (sections.length < 2) return null;
  return (
    <nav
      // 「詳しく」で見出しが変わったら作り直す（ふりがなの付いた字を書き換えないように）
      key={sections.map((s) => s.label).join("\n")}
      aria-labelledby="bill-contents-heading"
      className="print:hidden"
    >
      <RailFold
        id="bill-contents-fold"
        heading={<IconLabel icon={List}>このページの中身</IconLabel>}
        headingId="bill-contents-heading"
        gist={contentsGist(sections)}
      >
        <div
          ref={listRef}
          role="list"
          className="flex flex-wrap gap-2 wide:flex-col"
        >
          {sections.map((section) => (
            <div role="listitem" key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={(e) => {
                  // 別のタブや窓で開くときは、このページは動かない
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  press(section.id);
                }}
                aria-current={active === section.id ? "location" : undefined}
                className={`flex min-h-11 items-center rounded-full px-4 py-1.5 text-sm font-bold ${
                  active === section.id ? PRESS_SELECTED_CLASS : PRESS_CLASS
                }`}
              >
                <span>{section.label}</span>
              </a>
            </div>
          ))}
        </div>
      </RailFold>
    </nav>
  );
}
