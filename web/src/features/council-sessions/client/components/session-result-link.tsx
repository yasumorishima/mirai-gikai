"use client";

import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { routes } from "@/lib/routes";
import { SESSION_RESULT_SELECT } from "../../shared/utils/session-result-event";

type Props = {
  slug: string;
  result: string;
  className: string;
  children: ReactNode;
};

/**
 * 結果のまとめの 1 行。住所の result を変え、一覧へ動くのは一覧の側に任せる
 * （Next.js は、同じ住所や一度来た住所では動かないことがある）
 */
export function SessionResultLink({
  slug,
  result,
  className,
  children,
}: Props) {
  return (
    <Link
      href={routes.sessionBillsByResult(slug, result) as Route}
      scroll={false}
      // onNavigate は、同じタブで移るときだけ呼ばれる（別のタブで開くときは動かさない）
      onNavigate={() => window.dispatchEvent(new Event(SESSION_RESULT_SELECT))}
      className={className}
    >
      {children}
    </Link>
  );
}
