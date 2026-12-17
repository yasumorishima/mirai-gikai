import Image from "next/image";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { formatDateJST } from "@/lib/utils/date";
import type { BillWithContent } from "../../../shared/types";
import { getRejectedResultLabel } from "../../../shared/utils/bill-result-label";
import { getCompactBillTitle } from "../../../shared/utils/compact-bill-title";
import { getBillImage } from "../../../shared/utils/theme-photo";
import { BillStatusBadge } from "./bill-status-badge";
import { BillStatusMini } from "./bill-status-mini";
import { BillTag } from "./bill-tag";
import { OppositionNote } from "./opposition-note";
import { ThemePhotoLabel } from "./theme-photo-label";

interface CompactBillCardProps {
  bill: BillWithContent;
  className?: string;
  /** 題名の代わりに出すもの（サーバーで文節に分けた題名など）。無ければ題名の文字 */
  title?: ReactNode;
}

/**
 * コンパクトな水平レイアウトの議案カード
 * 過去定例会セクションや過去定例会議案一覧ページで使用
 */
export function CompactBillCard({
  bill,
  className,
  title,
}: CompactBillCardProps) {
  const displayTitle = title ?? getCompactBillTitle(bill);
  // 議案の写真が無ければテーマのイメージ写真
  const image = getBillImage(bill);
  const statusLabel = "提出";

  return (
    <Card
      data-difficulty-content
      className={`border-[0.5px] border-mirai-text-placeholder rounded-2xl shadow-none hover:bg-muted/50 transition-colors overflow-hidden ${className ?? ""}`}
    >
      <div className="flex">
        {/* コンテンツエリア */}
        <div className="flex-1 p-4 flex flex-col gap-2">
          <h3 className="font-bold text-[0.9375rem] leading-[1.6] line-clamp-2">
            {displayTitle}
          </h3>
          <div className="flex items-center gap-3">
            <BillStatusBadge
              status={bill.status}
              resultLabel={getRejectedResultLabel(bill)}
              className="w-fit"
            />
            {bill.published_at && (
              <span className="text-xs text-muted-foreground">
                {formatDateJST(bill.published_at)} {statusLabel}
              </span>
            )}
          </div>
          {/* 写真の横では進み具合の図を出さない（幅が足りない） */}
          {!image && (
            <BillStatusMini
              status={bill.status}
              resultLabel={getRejectedResultLabel(bill)}
            />
          )}
          <OppositionNote note={bill.opposition_note} />
          {/* テーマ（カード全体がリンクなので、ここは文字だけ） */}
          {bill.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {bill.tags.map((tag) => (
                <BillTag key={tag.id} tag={tag} />
              ))}
            </div>
          )}
        </div>

        {/* サムネイル画像 */}
        {image && (
          <div className="relative w-24 h-16 flex-shrink-0 self-center mr-4 rounded-lg overflow-hidden">
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover"
              sizes="96px"
            />
            {/* 小さい絵を隠しすぎないよう、字と余白を小さくする */}
            {image.themePhoto && (
              <ThemePhotoLabel className="right-1 bottom-1 px-1 text-[0.625rem]" />
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
