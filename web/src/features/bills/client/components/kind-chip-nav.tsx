import { Shapes } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";

/** 種類のボタン（請願・予算・賛否が分かれた議案など）。区と同じく、いつも畳んでおく */
export function KindChipNav({
  chips,
  activeKind,
  heading = "種類で探す",
}: {
  chips: { kind: string; label: string; count: number }[];
  /** いま見ている種類（色を変える） */
  activeKind?: string;
  heading?: string;
}) {
  if (chips.length === 0) return null;
  return (
    <nav aria-label={heading}>
      {/* 見出しが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない） */}
      <details key={heading}>
        <summary className={FOLD_SUMMARY_CLASS}>
          <IconLabel icon={Shapes}>{heading}</IconLabel>
          <FoldMark />
        </summary>
        {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
        <div
          role="list"
          className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 pt-1"
        >
          {chips.map(({ kind, label, count }) => {
            const active = kind === activeKind;
            return (
              <div role="listitem" key={kind} className="flex">
                <Link
                  href={routes.searchByKind(kind) as Route}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug ${
                    active ? PRESS_SELECTED_CLASS : PRESS_CLASS
                  }`}
                >
                  <span>{label}</span>
                  <span className="text-sm font-medium">
                    {count.toLocaleString()}件
                  </span>
                </Link>
              </div>
            );
          })}
        </div>
      </details>
    </nav>
  );
}
