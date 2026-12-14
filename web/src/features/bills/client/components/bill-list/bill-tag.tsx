import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { routes } from "@/lib/routes";
import type { BillTag as BillTagType } from "../../../shared/types";

interface BillTagProps {
  tag: BillTagType;
  /**
   * テーマの議案の一覧へのリンクにする。
   * カード全体がリンクのところでは付けない（リンクの中にリンクは置けない）。
   */
  linked?: boolean;
}

const TAG_CLASS =
  "inline-flex items-center justify-center font-medium text-black bg-mirai-surface-tag rounded-full";

export function BillTag({ tag, linked = false }: BillTagProps) {
  if (linked) {
    return (
      <Link
        href={routes.searchByTag(tag.id) as Route}
        aria-label={`テーマ「${tag.label}」の議案の一覧`}
        className={`${TAG_CLASS} min-h-9 px-4 py-1 text-sm underline-offset-2 hover:underline`}
      >
        {tag.label}
        <ChevronRight className="ml-0.5 h-4 w-4" aria-hidden />
      </Link>
    );
  }
  return <span className={`${TAG_CLASS} px-3 py-1 text-xs`}>{tag.label}</span>;
}
