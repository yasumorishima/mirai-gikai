"use client";

import { ChevronDown, X } from "lucide-react";
import type { Route } from "next";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { JumpBackLink } from "@/components/jump-back-link";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CompactBillCard } from "@/features/bills/client/components/bill-list/compact-bill-card";
import { ThemeLabel } from "@/features/bills/client/components/theme-chip-list";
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
  availableStatusFilters,
  filterBillsByStatus,
  filterByIds,
  filterComingSoonByStatus,
  type StatusFilterType,
} from "../../shared/utils/bill-status-filter";
import { filterResultMessage } from "../../shared/utils/filter-result-message";
import { firstItemCount } from "../../shared/utils/first-items";
import {
  findSessionPick,
  type SessionPick,
} from "../../shared/utils/session-pick";
import { SESSION_RESULT_SELECT } from "../../shared/utils/session-result-event";
import { countThemes, mostThemeNote } from "../../shared/utils/theme-counts";

type Props = {
  bills: BillWithContent[];
  comingSoonBills?: ComingSoonBill[];
  /** テーマのボタンの並び（tag id の順。トップのテーマのボタンと同じ） */
  tagOrder?: string[];
  /** 議案 ID ごとの、文節に分けた題名（サーバーで作る） */
  cardTitles?: Record<string, ReactNode>;
  /** 下の図の行を押したときの絞り込み（終わった回だけ） */
  picks?: SessionPick[];
};

/** 絞り込みのボタン。色は press-style.ts の決まり */
function filterButtonClass(active: boolean) {
  return `h-auto min-h-11 max-w-full big-text:[overflow-wrap:anywhere] rounded-full px-4 py-1.5 text-sm font-bold whitespace-normal ${
    active ? PRESS_SELECTED_CLASS : PRESS_CLASS
  }`;
}

const NO_PICKS: SessionPick[] = [];

/** これより多い一覧は、終わりに「しぼり込みへ戻る」を出す */
const LONG_LIST = 8;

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

  // 下の図の行から来たとき（住所の result・faction）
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

  const [selectedStatus, setActiveStatusFilter] =
    useState<StatusFilterType>("all");
  const statusFilters = availableStatusFilters(bills, comingSoonBills);
  // 結果が入って、選んでいたボタンが無くなったら「すべて」に戻す
  const activeStatusFilter = statusFilters.some((f) => f.key === selectedStatus)
    ? selectedStatus
    : "all";
  const [activeTagId, setActiveTagId] = useState<string | null>(initialTagId);
  const [opened, setOpened] = useState(searchParams.get("all") === "1");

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
    // 同じページの中の移動（「しぼり込みへ戻る」）でも起きるので、絞り込みが変わったときだけ
    const clearTag = () => {
      const pick = findSessionPick(
        picks,
        new URLSearchParams(window.location.search)
      );
      const key = pick ? `${pick.param}:${pick.value}` : "";
      if (key !== shownKey.current) setActiveTagId(null);
    };
    window.addEventListener("popstate", clearTag);
    return () => {
      window.removeEventListener(SESSION_RESULT_SELECT, showList);
      window.removeEventListener("popstate", clearTag);
    };
  }, [picks]);

  const uniqueTags = useMemo(
    () => sortTagsByOrder(getUniqueTags(bills, comingSoonBills), tagOrder),
    [bills, comingSoonBills, tagOrder]
  );

  const byStatus = useMemo(
    () =>
      activePick
        ? {
            bills: filterByIds(bills, activePick.bills),
            comingSoon: filterByIds(comingSoonBills, activePick.bills),
          }
        : {
            bills: filterBillsByStatus(bills, activeStatusFilter),
            comingSoon: filterComingSoonByStatus(
              comingSoonBills,
              activeStatusFilter
            ),
          },
    [bills, comingSoonBills, activeStatusFilter, activePick]
  );
  const filteredBills = filterByTag(byStatus.bills, activeTagId);
  const filteredComingSoon = filterByTag(byStatus.comingSoon, activeTagId);

  // テーマの棒は、いまの結果での絞り込みの中で数える（押したあとの件数と合うように）
  const themeCounts = useMemo(
    () => countThemes([...byStatus.bills, ...byStatus.comingSoon], uniqueTags),
    [byStatus, uniqueTags]
  );
  const maxThemeCount = Math.max(1, ...themeCounts.map((c) => c.count));
  const themeNote = mostThemeNote(themeCounts);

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

  // 長い一覧は初めの分だけ見せる
  const firstCount = firstItemCount(filteredBills.length, opened);
  const restCount = filteredBills.length - firstCount;
  const listRef = useRef<HTMLDivElement>(null);
  const showRest = () => {
    // ボタンは消えるので、キーボードと読み上げの位置を、続きの初めの議案へ移す
    const next = listRef.current?.children[firstCount];
    flushSync(() => setOpened(true));
    next?.querySelector("a")?.focus({ preventScroll: true });
  };

  // 議案へ移る前に、いまの見え方を住所に残す（戻ったときに同じ所から読めるように）。
  // 開いたことは ?all=1 に書き、# は外す（付いていると、戻ったときに一覧の先頭へ飛ぶ）
  const rememberPlace = () => {
    const url = new URL(window.location.href);
    if (opened) url.searchParams.set("all", "1");
    url.hash = "";
    if (url.href !== window.location.href) {
      window.history.replaceState(null, "", url);
    }
  };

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
        // 件数は大見出しと下のボタンにあるので、目では出さない（図の行などから移る先と、読み上げの見出し）
        className="sr-only"
      >
        議案の一覧
      </h2>
      {/* 絞り込みのボタン。結果のボタンの続きに、テーマを開くボタンを並べる */}
      <div className="flex flex-wrap items-start gap-2 print:hidden noscript:hidden">
        {(statusFilters.length > 0 || activePick) && (
          <div
            role="group"
            aria-labelledby="filter-by-result"
            className="contents"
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
                key={`${filter.key}:${filter.count}`}
                variant="ghost"
                aria-pressed={!activePick && activeStatusFilter === filter.key}
                onClick={() => selectStatus(filter.key)}
                className={filterButtonClass(
                  !activePick && activeStatusFilter === filter.key
                )}
              >
                <span>
                  {filter.label}
                  <span className="ml-1.5 font-normal tabular-nums">
                    {`${filter.count}件`}
                  </span>
                </span>
              </Button>
            ))}
          </div>
        )}
        {uniqueTags.length > 0 && (
          // 数が多いので畳む。開いたら横いっぱいに広げ、選んだら閉じて、結果がすぐ下に見えるようにする
          <details ref={themeRef} className="chip-fold">
            <summary
              className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-full px-4 py-1.5 text-sm font-bold [&::-webkit-details-marker]:hidden ${
                activeTag ? PRESS_SELECTED_CLASS : PRESS_CLASS
              }`}
            >
              {/* 言葉が変わったら外側ごと作り直す。ふりがなは外側の中身を書き換えるので、中だけ出し入れするとページが落ちる */}
              <span key={activeTag?.id ?? "none"}>
                テーマ
                {activeTag && (
                  <>
                    ：<ThemeLabelText label={activeTag.label} />
                  </>
                )}
              </span>
              <ChevronDown
                aria-hidden
                className="fold-mark-arrow size-4 shrink-0"
              />
            </summary>
            <div className="rounded-2xl border border-mirai-panel bg-white p-4">
              {themeNote && (
                <p key={themeNote} className="mb-2 text-sm">
                  {/* 「の19件」だけが次の行に落ちないように */}
                  <span className="inline-block">いちばん多いのは</span>
                  <span className="inline-block">{themeNote}</span>
                </p>
              )}
              <div
                role="group"
                aria-label="テーマでしぼる"
                className="flex flex-col gap-2"
              >
                <Button
                  variant="outline"
                  aria-pressed={activeTagId === null}
                  onClick={() => selectTag(null)}
                  className={`${filterButtonClass(activeTagId === null)} self-start`}
                >
                  すべてのテーマ
                </Button>
                {/* 棒の長さで、どのテーマの議案が多い回かも分かるように */}
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] gap-2 md:grid-cols-2">
                  {themeCounts.map(({ tag, count }) => (
                    <Button
                      // 件数が変わったら作り直す（ふりがなの付いた字を書き換えないように）
                      key={`${tag.id}:${count}`}
                      variant="outline"
                      aria-pressed={activeTagId === tag.id}
                      // 0 件のテーマは押しても何も出ない（選んでいるものは外せるように残す）
                      disabled={count === 0 && activeTagId !== tag.id}
                      onClick={() => selectTag(tag.id)}
                      className={`flex h-auto min-h-14 flex-col items-stretch justify-between gap-1.5 rounded-xl px-3 py-2 text-left text-sm font-bold whitespace-normal ${
                        activeTagId === tag.id
                          ? PRESS_SELECTED_CLASS
                          : count === 0
                            ? "border-dashed border-mirai-border bg-white text-mirai-text-secondary disabled:opacity-100"
                            : PRESS_CLASS
                      }`}
                    >
                      <span>
                        <ThemeLabel label={tag.label} />
                      </span>
                      <span className="flex items-center gap-2">
                        <span aria-hidden="true" className="flex-1">
                          <span
                            className={`block h-2 rounded-full ${
                              activeTagId === tag.id
                                ? "bg-primary-foreground forced-colors:bg-[HighlightText]"
                                : "bg-mirai-mark forced-colors:bg-[ButtonText]"
                            }`}
                            style={{
                              width: `${(count / maxThemeCount) * 100}%`,
                            }}
                          />
                        </span>
                        {/* 幅をそろえ、棒の長さを比べられるようにする */}
                        <span className="min-w-[2.75rem] shrink-0 text-right tabular-nums">
                          {count}件
                        </span>
                      </span>
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-mirai-text-secondary">
                  1つの議案に、テーマが2つ付いていることもあります。
                </p>
              </div>
            </div>
          </details>
        )}
      </div>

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
            <div
              ref={listRef}
              role="list"
              onClickCapture={rememberPlace}
              className="flex flex-col gap-3 wide:grid wide:grid-cols-2"
            >
              {filteredBills.map((bill, i) => (
                <div
                  role="listitem"
                  // 印刷と、「残りも見る」を押せない（スクリプトが動かない）ときは全部出す
                  className={
                    i < firstCount
                      ? undefined
                      : "hidden print:block noscript:block"
                  }
                  // 会派の賛否の一行もカードの中の文なので、外側のこの key に足す
                  key={`${billCardKey(bill)}\n${activePick?.notes?.[bill.id] ?? ""}`}
                >
                  <Link
                    href={routes.billDetail(bill.id) as Route}
                    className="block h-full"
                  >
                    <CompactBillCard
                      className="h-full"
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

          {restCount > 0 && (
            <Button
              // 件数が変わったら作り直す（ふりがなの付いた字を書き換えないように）
              key={restCount}
              variant="outline"
              onClick={showRest}
              className={`h-auto min-h-14 w-full rounded-xl px-4 py-3 text-base font-bold whitespace-normal print:hidden ${PRESS_CLASS}`}
            >
              <span>{`残りの${restCount}件も見る`}</span>
              <ChevronDown aria-hidden className="size-5 shrink-0" />
            </Button>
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

          {filteredBills.length + filteredComingSoon.length > LONG_LIST && (
            <div className="noscript:hidden">
              <JumpBackLink targetId="session-bills">
                しぼり込みへ戻る
              </JumpBackLink>
            </div>
          )}
        </>
      )}
    </div>
  );
}
