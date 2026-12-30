import Image from "next/image";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { formatDateJa } from "@/lib/utils/date";
import type { BillWithContent } from "../../../shared/types";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import { getCompactBillTitle } from "../../../shared/utils/compact-bill-title";
import {
  getBillImage,
  getBillImageLabel,
} from "../../../shared/utils/theme-photo";
import { BillStatusBadge } from "./bill-status-badge";
import { BillStatusMini } from "./bill-status-mini";
import { BillTag } from "./bill-tag";
import { OppositionNote } from "./opposition-note";

interface CompactBillCardProps {
  bill: BillWithContent;
  className?: string;
  /** 題名の代わりに出すもの（サーバーで文節に分けた題名など）。無ければ題名の文字 */
  title?: ReactNode;
  /** 区で探したときに出す場所（例：鶴見区・西区）。題名に区の名前が無い議案でも、なぜ出たか分かるように */
  place?: ReactNode;
}

/**
 * コンパクトな水平レイアウトの議案カード
 * トップの定例会の議案・定例会の議案一覧・「探す」の結果で使う
 */
export function CompactBillCard({
  bill,
  className,
  title,
  place,
}: CompactBillCardProps) {
  const displayTitle = title ?? getCompactBillTitle(bill);
  // 議案の写真が無ければ種別の絵、それも無ければテーマの絵
  const image = getBillImage(bill);
  const imageLabel = image ? getBillImageLabel(image) : null;
  const statusLabel = "提出";

  return (
    <Card
      data-difficulty-content
      className={`border-mirai-press-border rounded-2xl shadow-none hover:bg-mirai-press-hover transition-colors overflow-hidden break-inside-avoid @container ${className ?? ""}`}
    >
      {/*
        狭い幅では、題をカードの幅いっぱいに出し、絵はその下の段の右に置く
        （絵の横に題を入れると、題が細い柱のように長く折れる）。
        字に対してごく狭いとき（字をとても大きくしたときなど）は、絵の横の字が 1〜2 文字ずつ折れるので、絵を出さない
      */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_1fr] gap-x-4 gap-y-2 p-4 @max-[17rem]:gap-x-0 wrap-break-word">
        {/* 題は切らない（スマホの幅では 2 行だと半分以上の議案で切れ、何の議案か分からない） */}
        <h3
          className={`font-bold text-[0.9375rem] leading-[1.6] col-span-2 ${image ? "@md:col-span-1" : ""}`}
        >
          {displayTitle}
        </h3>
        <div
          className={`row-start-2 flex min-w-0 flex-col gap-2 ${image ? "" : "col-span-2"}`}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <BillStatusBadge
              status={bill.status}
              resultLabel={getResultLabel(bill)}
              className="w-fit"
            />
            {bill.published_at && (
              <span className="text-xs text-muted-foreground">
                {formatDateJa(bill.published_at)} {statusLabel}
              </span>
            )}
          </div>
          {place && <p className="text-sm text-mirai-text">場所：{place}</p>}
          {/* 写真の横では進み具合の図を出さない（幅が足りない） */}
          {!image && (
            <BillStatusMini
              status={bill.status}
              resultLabel={getResultLabel(bill)}
              billName={bill.name}
              noCommittee={bill.no_committee}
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

        {/* サムネイル画像（小さい絵を隠さないよう、種別の名前・「イメージ」の字は絵の下に出す） */}
        {image && (
          <div className="col-start-2 row-start-2 flex flex-col items-center gap-1 self-start @max-[17rem]:hidden @md:row-span-2 @md:row-start-1 @md:self-center">
            <div className="relative w-24 h-16 rounded-lg overflow-hidden">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                className={`object-cover ${imageLabel ? "mirai-line-art" : "dark:brightness-75"}`}
                sizes="96px"
              />
            </div>
            {imageLabel && (
              <span
                // 「イメージ」だけが単語で読まれても意味が分からないので、読み上げでは飛ばす
                aria-hidden={image.themePhoto != null || undefined}
                className="text-[0.625rem] leading-none text-muted-foreground"
              >
                {imageLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
