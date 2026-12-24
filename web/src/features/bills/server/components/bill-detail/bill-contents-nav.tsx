import { List } from "lucide-react";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import type { BillSection } from "../../../shared/utils/bill-sections";

/** 長い議案ページの、読みたい所へすぐ移るための目次 */
export function BillContentsNav({ sections }: { sections: BillSection[] }) {
  if (sections.length < 2) return null;
  return (
    <nav
      // 「詳しく」で見出しが変わったら作り直す（ふりがなの付いた字を書き換えないように）
      key={sections.map((s) => s.label).join("\n")}
      aria-labelledby="bill-contents-heading"
      className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4 print:hidden"
    >
      <p id="bill-contents-heading" className="text-base font-bold">
        <IconLabel icon={List}>このページの中身</IconLabel>
      </p>
      <div role="list" className="flex flex-wrap gap-2">
        {sections.map((section) => (
          <div role="listitem" key={section.id}>
            <a
              href={`#${section.id}`}
              className={`flex min-h-11 items-center rounded-full px-4 py-1.5 text-sm font-bold ${PRESS_CLASS}`}
            >
              <span>{section.label}</span>
            </a>
          </div>
        ))}
      </div>
    </nav>
  );
}
