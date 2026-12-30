import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import type { BillTag as BillTagType } from "../../../shared/types";
import { splitThemeLabel } from "../../../shared/utils/theme-label";
import { ThemeLabelText } from "../theme-label-text";

interface BillTagProps {
  tag: BillTagType;
  /**
   * テーマの議案の一覧へのリンクにする。
   * カード全体がリンクのところでは付けない（リンクの中にリンクは置けない）。
   */
  linked?: boolean;
}

const TAG_CLASS = "inline-flex items-center justify-center font-medium";

export function BillTag({ tag, linked = false }: BillTagProps) {
  if (linked) {
    return (
      <Link
        href={routes.searchByTag(tag.id) as Route}
        aria-label={`テーマ「${splitThemeLabel(tag.label).text}」の議案の一覧`}
        className={`${TAG_CLASS} ${PRESS_CLASS} min-h-11 rounded-full px-4 py-1 text-sm`}
      >
        <ThemeLabelText label={tag.label} />
        <ChevronRight
          className="ml-0.5 h-4 w-4 text-primary-accent"
          aria-hidden
        />
      </Link>
    );
  }
  return (
    // 押せないので、ボタンの形にしない
    <span className={`${TAG_CLASS} text-xs text-mirai-text`}>
      <ThemeLabelText label={tag.label} />
    </span>
  );
}
