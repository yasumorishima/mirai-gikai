"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Route } from "next";
import { useEffect } from "react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { crawlRel } from "@/lib/seo/crawl-rules";
import {
  type SearchPageRange,
  searchPageRange,
} from "../../shared/utils/search-page";

/** 押して移っている途中のページ（ページごとに作り直されるので、外に持つ） */
let pressedPage: number | null = null;

interface SearchPageNavProps {
  total: number;
  range: SearchPageRange;
  /** 前と次のページの住所 */
  prevHref: string;
  nextHref: string;
  /** ページを変えたあと、キーボードと読み上げの位置を移す先の id */
  resultsId: string;
}

/** 探した結果の「続きを見る」「前の議案を見る」。1 ページに収まるときは出さない。 */
export function SearchPageNav({
  total,
  range,
  prevHref,
  nextHref,
  resultsId,
}: SearchPageNavProps) {
  // Next.js のリンクは画面を動かすだけで、キーボードの位置は一覧の下に残る。
  // ここのボタンで動いたときだけ移す（ブラウザの「戻る」などでは動かさない）。
  useEffect(() => {
    if (pressedPage !== range.page) return;
    pressedPage = null;
    document.getElementById(resultsId)?.focus({ preventScroll: true });
  }, [range.page, resultsId]);

  if (range.lastPage === 1) return null;
  return (
    <nav
      aria-label="議案の一覧の続き"
      className="flex flex-col gap-3 pt-2 md:flex-row md:justify-center"
    >
      {range.page > 1 && (
        <Button
          // 件数の字が変わるので、ページごとに作り直す（ふりがなが付いた文字は React が書き換えられない）
          key={`prev-${range.page}`}
          asChild
          variant="outline"
          className="h-auto min-h-13 whitespace-normal"
        >
          <Link
            href={prevHref as Route}
            rel={crawlRel(prevHref)}
            onNavigate={() => {
              pressedPage = range.page - 1;
            }}
          >
            <ArrowLeft aria-hidden />
            <span>{`前の議案を見る（${rangeText(searchPageRange(total, range.page - 1))}）`}</span>
          </Link>
        </Button>
      )}
      {range.page < range.lastPage && (
        <Button
          key={`next-${range.page}`}
          asChild
          className="h-auto min-h-13 whitespace-normal"
        >
          <Link
            href={nextHref as Route}
            rel={crawlRel(nextHref)}
            onNavigate={() => {
              pressedPage = range.page + 1;
            }}
          >
            <span>{`続きを見る（${rangeText(searchPageRange(total, range.page + 1))}）`}</span>
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      )}
    </nav>
  );
}

function rangeText({ from, to }: SearchPageRange): string {
  return from === to
    ? `${from.toLocaleString()}件目`
    : `${from.toLocaleString()}〜${to.toLocaleString()}件目`;
}
