import type { Route } from "next";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";

type KindChip = { kind: string; label: string; count: number };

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
