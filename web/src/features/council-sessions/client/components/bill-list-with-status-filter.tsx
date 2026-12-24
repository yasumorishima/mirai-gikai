"use client";

import { X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CompactBillCard } from "@/features/bills/client/components/bill-list/compact-bill-card";
import { ThemeLabelText } from "@/features/bills/client/components/theme-label-text";
import type {
  BillTag,
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";
import { billCardKey } from "@/features/bills/shared/utils/bill-card-key";
import { sortTagsByOrder } from "@/features/bills/shared/utils/theme-chips";
import { routes } from "@/lib/routes";
import {
  filterBillsByStatus,
  filterByIds,
  filterComingSoonByStatus,
  hasOpposedBills,
  type StatusFilterType,
} from "../../shared/utils/bill-status-filter";
import { filterResultMessage } from "../../shared/utils/filter-result-message";
import {
  findSessionPick,
  type SessionPick,
} from "../../shared/utils/session-pick";
import { SESSION_RESULT_SELECT } from "../../shared/utils/session-result-event";

type Props = {
  bills: BillWithContent[];
  comingSoonBills?: ComingSoonBill[];
  /** テーマのボタンの並び（tag id の順。トップのテーマのボタンと同じ） */
  tagOrder?: string[];
  /** 議案 ID ごとの、文節に分けた題名（サーバーで作る） */
  cardTitles?: Record<string, ReactNode>;
  /** 上の図の行を押したときの絞り込み（終わった回だけ） */
  picks?: SessionPick[];
};

/** 絞り込みのボタン。色は press-style.ts の決まり */
function filterButtonClass(active: boolean) {
  return `h-auto min-h-11 rounded-full px-4 py-1.5 text-sm font-bold whitespace-normal ${
    active ? PRESS_SELECTED_CLASS : PRESS_CLASS
  }`;
}

const NO_PICKS: SessionPick[] = [];

function filterByTag<T extends { tags: BillTag[] }>(
  items: T[],
  tagId: string | null
): T[] {
  if (!tagId) return items;
  return items.filter((item) => item.tags.some((t) => t.id === tagId));
}

function getUniqueTags(
  bills: BillWithContent[],
  comingSoonBills: ComingSoonBill[]
): BillTag[] {
  const tagMap = new Map<string, BillTag>();
  for (const bill of bills) {
    for (const tag of bill.tags) {
      if (!tagMap.has(tag.id)) {
        tagMap.set(tag.id, tag);
      }
    }
  }
  for (const bill of comingSoonBills) {
    for (const tag of bill.tags) {
      if (!tagMap.has(tag.id)) {
        tagMap.set(tag.id, tag);
      }
    }
  }
  return Array.from(tagMap.values());
}

export function BillListWithStatusFilter({
  bills,
  comingSoonBills = [],
  tagOrder = [],
  cardTitles,
  picks = NO_PICKS,
}: Props) {
  const searchParams = useSearchParams();
  const initialTagId = searchParams.get("tag");

  // 上の図の行から来たとき（住所の result・faction）
  const activePick = findSessionPick(picks, searchParams);
  const activeKey = activePick ? `${activePick.param}:${activePick.value}` : "";

  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownKey = useRef(activeKey);
  useEffect(() => {
    // 絞り込み中のボタンを押すとボタンごと消えるので、キーボードの位置を一覧へ移す
    const lost = document.activeElement === document.body;
    if (activeKey !== shownKey.current && lost) {
      headingRef.current?.focus({ preventScroll: true });
    }
    shownKey.current = activeKey;
  }, [activeKey]);

  const [activeStatusFilter, setActiveStatusFilter] =
    useState<StatusFilterType>("all");
  const [activeTagId, setActiveTagId] = useState<string | null>(initialTagId);

  // まとめの行を押したら（同じ行の押し直しも）、件数が合うようにテーマを外し、
  // 画面・キーボード・読み上げの位置を一覧へ移す
  useEffect(() => {
    const showList = () => {
      setActiveTagId(null);
      headingRef.current?.scrollIntoView({ block: "start" });
      headingRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener(SESSION_RESULT_SELECT, showList);
    // 戻る・進むで前の絞り込みに戻ったときも、テーマは外す（重なって 0 件にならないように）
    const clearTag = () => setActiveTagId(null);
    window.addEventListener("popstate", clearTag);
    return () => {
      window.removeEventListener(SESSION_RESULT_SELECT, showList);
      window.removeEventListener("popstate", clearTag);
    };
  }, []);

  const uniqueTags = useMemo(
    () => sortTagsByOrder(getUniqueTags(bills, comingSoonBills), tagOrder),
    [bills, comingSoonBills, tagOrder]
  );

  const filteredBills = useMemo(() => {
    const byStatus = activePick
      ? filterByIds(bills, activePick.bills)
      : filterBillsByStatus(bills, activeStatusFilter);
    return filterByTag(byStatus, activeTagId);
  }, [bills, activeStatusFilter, activeTagId, activePick]);

  const filteredComingSoon = useMemo(() => {
    const byStatus = activePick
      ? filterByIds(comingSoonBills, activePick.bills)
      : filterComingSoonByStatus(comingSoonBills, activeStatusFilter);
    return filterByTag(byStatus, activeTagId);
  }, [comingSoonBills, activeStatusFilter, activeTagId, activePick]);

  const themeRef = useRef<HTMLDetailsElement>(null);
  const activeTag = uniqueTags.find((tag) => tag.id === activeTagId);
  const selectTag = (id: string | null) => {
    setActiveTagId(id);
    const details = themeRef.current;
    if (!details) return;
    details.open = false;
    // 押したボタンは隠れるので、キーボードの位置を折りたたみの行へ移す
    const summary = details.querySelector("summary");
    summary?.focus({ preventScroll: true });
    details.scrollIntoView({ block: "nearest" });
  };

  const selectStatus = (key: StatusFilterType) => {
    setActiveStatusFilter(key);
    // 図の行での絞り込みをやめる（住所からも外す）
    const url = new URL(window.location.href);
    if (!url.searchParams.has("result") && !url.searchParams.has("faction")) {
      return;
    }
    url.searchParams.delete("result");
    url.searchParams.delete("faction");
    url.hash = "";
    window.history.replaceState(null, "", url);
  };

  // 反対があった議案が 1 件も無い回（賛否の一覧がまだ無い回など）はボタンを出さない
  const hasOpposed = hasOpposedBills(bills);
  const statusFilters: {
    key: StatusFilterType;
    label: string;
  }[] = [
    { key: "all", label: "すべて" },
    { key: "approved", label: "可決など" },
    { key: "rejected", label: "否決・不採択など" },
    ...(hasOpposed
      ? [{ key: "opposed" as const, label: "賛否が分かれた議案" }]
      : []),
    { key: "other", label: "その他" },
  ];

  const noResults =
    filteredBills.length === 0 && filteredComingSoon.length === 0;
  const resultMessage = filterResultMessage(
    filteredBills.length,
    filteredComingSoon.length
  );

  return (
    <div className="flex flex-col gap-4">
      <h2
        id="session-bills"
        ref={headingRef}
        tabIndex={-1}
        className="text-lg font-bold text-black outline-hidden"
      >
        議案の一覧
      </h2>
      {/* ステータスフィルターボタン */}
      <div
        role="group"
        aria-labelledby="filter-by-result"
        className="flex flex-wrap gap-2 print:hidden"
      >
        <p id="filter-by-result" className="w-full text-sm font-bold">
          結果でしぼる
        </p>
        {activePick && (
          <Button
            // 言葉が変わったら作り直す（ふりがなが付いた文字を React が書き換えないように）
            key={activeKey}
            variant="ghost"
            aria-pressed
            onClick={() => selectStatus("all")}
            className={filterButtonClass(true)}
          >
            <span>{activePick.label}</span>
            <X aria-hidden className="size-4" />
          </Button>
        )}
        {statusFilters.map((filter) => (
          <Button
            key={filter.key}
            variant="ghost"
            aria-pressed={!activePick && activeStatusFilter === filter.key}
            onClick={() => selectStatus(filter.key)}
            className={filterButtonClass(
              !activePick && activeStatusFilter === filter.key
            )}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {/* タグフィルターボタン */}
      {uniqueTags.length > 0 && (
        // 数が多いので畳む。選んだら閉じて、結果がすぐ下に見えるようにする
        <details
          ref={themeRef}
          className="rounded-2xl border border-mirai-panel bg-white px-4 py-1 print:hidden"
        >
          <summary className={FOLD_SUMMARY_CLASS}>
            {/* 言葉が変わったら外側ごと作り直す。ふりがなは外側の中身を書き換えるので、中だけ出し入れするとページが落ちる */}
            <span key={activeTag?.id ?? "none"}>
              テーマでしぼる
              {activeTag && (
                <span className="block text-sm">
                  いま：
                  <ThemeLabelText label={activeTag.label} />
                </span>
              )}
            </span>
            <FoldMark />
          </summary>
          <div
            role="group"
            aria-label="テーマでしぼる"
            className="flex flex-wrap gap-2 pt-1 pb-3"
          >
            <Button
              variant="outline"
              aria-pressed={activeTagId === null}
              onClick={() => selectTag(null)}
              className={filterButtonClass(activeTagId === null)}
            >
              すべてのテーマ
            </Button>
            {uniqueTags.map((tag) => (
              <Button
                key={tag.id}
                variant="outline"
                aria-pressed={activeTagId === tag.id}
                onClick={() => selectTag(tag.id)}
                className={filterButtonClass(activeTagId === tag.id)}
              >
                <ThemeLabelText label={tag.label} />
              </Button>
            ))}
          </div>
        </details>
      )}

      {/* 絞り込んだ結果の件数。変わったら画面読み上げでも伝える。
          中の p は件数ごとに作り直す（続けて押すと、前の件数に付けたふりがなが
          遅れて届き、新しい件数を上書きするため） */}
      <div
        role="status"
        className={
          noResults
            ? "text-center py-12 text-muted-foreground"
            : "text-sm text-mirai-text-muted"
        }
      >
        <p key={resultMessage}>{resultMessage}</p>
      </div>

      {/* 議案リスト */}
      {!noResults && (
        <>
          {filteredBills.length > 0 && (
            <div role="list" className="flex flex-col gap-3">
              {filteredBills.map((bill) => (
                <div
                  role="listitem"
                  // 会派の賛否の一行もカードの中の文なので、外側のこの key に足す
                  key={`${billCardKey(bill)}\n${activePick?.notes?.[bill.id] ?? ""}`}
                >
                  <Link
                    href={routes.billDetail(bill.id) as Route}
                    className="block"
                  >
                    <CompactBillCard
                      bill={
                        activePick?.notes?.[bill.id]
                          ? {
                              ...bill,
                              opposition_note: activePick.notes[bill.id],
                            }
                          : bill
                      }
                      title={cardTitles?.[bill.id]}
                    />
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* これから掲載される議案 */}
          {filteredComingSoon.length > 0 && (
            <div className="flex flex-col gap-6 mt-4">
              <div className="flex flex-col gap-2">
                <h3 className="text-[1.375rem] font-bold text-black leading-[1.48]">
                  これから掲載される議案
                </h3>
                <p className="text-xs text-mirai-text-secondary">
                  順次掲載されていきます
                </p>
              </div>
              <div className="flex flex-col gap-3">
                {filteredComingSoon.map((bill) => (
                  <Card
                    key={`${bill.id}\n${bill.title}`}
                    className="border border-mirai-panel"
                  >
                    <CardContent className="flex items-center justify-between py-4 px-5">
                      <div className="flex flex-col gap-1 min-w-0">
                        <h4 className="font-bold text-base text-black leading-tight">
                          {bill.title || bill.name}
                        </h4>
                        {bill.title && bill.title !== bill.name && (
                          <p className="text-xs text-mirai-text-subtle">
                            {bill.name}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
