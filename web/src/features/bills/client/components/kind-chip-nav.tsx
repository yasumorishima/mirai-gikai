import { Shapes } from "lucide-react";
import type { Route } from "next";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";

type KindChip = { kind: string; label: string; count: number };

/** 種類のボタン（請願・予算・賛否が分かれた議案など）。区と同じく、いつも畳んでおく */
export function KindChipNav({ chips }: { chips: KindChip[] }) {
  if (chips.length === 0) return null;
  return (
    <nav aria-label="種類で探す">
      <details>
        <summary className={FOLD_SUMMARY_CLASS}>
          <IconLabel icon={Shapes}>種類で探す</IconLabel>
          <FoldMark />
        </summary>
        <KindChipList chips={chips} />
      </details>
    </nav>
  );
}

/** 種類のボタンの並び */
export function KindChipList({ chips }: { chips: KindChip[] }) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div
      role="list"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] gap-2 pt-1"
    >
      {chips.map(({ kind, label, count }) => (
        <div role="listitem" key={kind} className="flex">
          <Link
            href={routes.searchByKind(kind) as Route}
            className={`flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug ${PRESS_CLASS}`}
          >
            <span>{label}</span>
            <span className="text-sm font-medium">
              {count.toLocaleString()}件
            </span>
          </Link>
        </div>
      ))}
    </div>
  );
}
