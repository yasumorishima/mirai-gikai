"use client";

import type { Route } from "next";
import type { ReactNode } from "react";
import Link from "@/components/link";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { SESSION_RESULT_SELECT } from "../../shared/utils/session-result-event";

type Props = {
  href: string;
  className: string;
  children: ReactNode;
};

/**
 * 図の 1 行（結果・会派）。住所の result か faction を変え、一覧へ動くのは一覧の側に任せる
 * （Next.js は、同じ住所や一度来た住所では動かないことがある）
 */
export function SessionResultLink({ href, className, children }: Props) {
  return (
    <Link
      href={href as Route}
      rel={crawlRel(href)}
      scroll={false}
      // onNavigate は、同じタブで移るときだけ呼ばれる（別のタブで開くときは動かさない）
      onNavigate={() => window.dispatchEvent(new Event(SESSION_RESULT_SELECT))}
      className={className}
    >
      {children}
    </Link>
  );
}
