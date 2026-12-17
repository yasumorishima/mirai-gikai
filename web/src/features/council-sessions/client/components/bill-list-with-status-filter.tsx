"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CompactBillCard } from "@/features/bills/client/components/bill-list/compact-bill-card";
import type {
  BillTag,
  BillWithContent,
  ComingSoonBill,
} from "@/features/bills/shared/types";
import { sortTagsByOrder } from "@/features/bills/shared/utils/theme-chips";

type StatusFilterType = "all" | "approved" | "rejected" | "opposed" | "other";

type Props = {
  bills: BillWithContent[];
  comingSoonBills?: ComingSoonBill[];
  /** テーマのボタンの並び（tag id の順。トップのテーマのボタンと同じ） */
  tagOrder?: string[];
  /** 議案 ID ごとの、文節に分けた題名（サーバーで作る） */
  cardTitles?: Record<string, ReactNode>;
};

function filterBillsByStatus(
  bills: BillWithContent[],
  filter: StatusFilterType
): BillWithContent[] {
  switch (filter) {
    case "approved":
      return bills.filter((b) => b.status === "approved");
    case "rejected":
      return bills.filter((b) => b.status === "rejected");
    case "opposed":
      return bills.filter((b) => b.opposition_note);
    case "other":
      return bills.filter(
        (b) => b.status !== "approved" && b.status !== "rejected"
      );
    default:
      return bills;
  }
}

function filterComingSoonByStatus(
  bills: ComingSoonBill[],
  filter: StatusFilterType
): ComingSoonBill[] {
  switch (filter) {
    case "approved":
      return bills.filter((b) => b.status === "approved");
    case "rejected":
      return bills.filter((b) => b.status === "rejected");
    // 要約がまだの議案は、カードに賛否を出していないので絞り込みにも入れない
    case "opposed":
      return [];
    case "other":
      return bills.filter(
        (b) => b.status !== "approved" && b.status !== "rejected"
      );
    default:
      return bills;
  }
}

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
}: Props) {
  const searchParams = useSearchParams();
  const initialTagId = searchParams.get("tag");

  const [activeStatusFilter, setActiveStatusFilter] =
    useState<StatusFilterType>("all");
  const [activeTagId, setActiveTagId] = useState<string | null>(initialTagId);

  const uniqueTags = useMemo(
    () => sortTagsByOrder(getUniqueTags(bills, comingSoonBills), tagOrder),
    [bills, comingSoonBills, tagOrder]
  );

  const filteredBills = useMemo(() => {
    const byStatus = filterBillsByStatus(bills, activeStatusFilter);
    return filterByTag(byStatus, activeTagId);
  }, [bills, activeStatusFilter, activeTagId]);

  const filteredComingSoon = useMemo(() => {
    const byStatus = filterComingSoonByStatus(
      comingSoonBills,
      activeStatusFilter
    );
    return filterByTag(byStatus, activeTagId);
  }, [comingSoonBills, activeStatusFilter, activeTagId]);

  // 反対があった議案が 1 件も無い回（賛否の一覧がまだ無い回など）はボタンを出さない
  const hasOpposed = bills.some((b) => b.opposition_note);
  const statusFilters: {
    key: StatusFilterType;
    label: string;
  }[] = [
    { key: "all", label: "すべて" },
    { key: "approved", label: "可決" },
    { key: "rejected", label: "否決・不採択など" },
    ...(hasOpposed
      ? [{ key: "opposed" as const, label: "反対があった議案" }]
      : []),
    { key: "other", label: "その他" },
  ];

  const noResults =
    filteredBills.length === 0 && filteredComingSoon.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {/* ステータスフィルターボタン */}
      <div className="flex flex-wrap gap-3">
        {statusFilters.map((filter) => (
          <Button
            key={filter.key}
            variant="ghost"
            onClick={() => setActiveStatusFilter(filter.key)}
            className={`h-[29px] px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
              activeStatusFilter === filter.key
                ? "bg-mirai-gradient text-black hover:bg-mirai-gradient"
                : "bg-mirai-surface-grouped text-mirai-text-muted hover:bg-mirai-surface-muted"
            }`}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {/* タグフィルターボタン */}
      {uniqueTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            onClick={() => setActiveTagId(null)}
            className={`h-[29px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
              activeTagId === null
                ? "bg-mirai-gradient text-black hover:bg-mirai-gradient"
                : "bg-mirai-surface-grouped text-mirai-text-muted hover:bg-mirai-surface-muted"
            }`}
          >
            すべてのテーマ
          </Button>
          {uniqueTags.map((tag) => (
            <Button
              key={tag.id}
              variant="ghost"
              onClick={() => setActiveTagId(tag.id)}
              className={`h-[29px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                activeTagId === tag.id
                  ? "bg-mirai-gradient text-black hover:bg-mirai-gradient"
                  : "bg-mirai-surface-grouped text-mirai-text-muted hover:bg-mirai-surface-muted"
              }`}
            >
              {tag.label}
            </Button>
          ))}
        </div>
      )}

      {/* 議案リスト */}
      {noResults ? (
        <p className="text-center py-12 text-muted-foreground">
          該当する議案がありません
        </p>
      ) : (
        <>
          {filteredBills.length > 0 && (
            <div className="flex flex-col gap-3">
              {filteredBills.map((bill) => (
                <Link key={bill.id} href={`/bills/${bill.id}`}>
                  <CompactBillCard bill={bill} title={cardTitles?.[bill.id]} />
                </Link>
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
                  <Card key={bill.id} className="border border-black">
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
