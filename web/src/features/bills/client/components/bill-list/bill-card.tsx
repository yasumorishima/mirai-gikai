import Image from "next/image";
import { RubySafeLineClamp } from "@/components/ruby-safe-line-clamp";
import { Card, CardHeader } from "@/components/ui/card";
import { siteConfig } from "@/config/site.config";
import { Phrased } from "@/lib/phrase/phrased";
import { formatDateJa } from "@/lib/utils/date";
import type { BillWithContent } from "../../../shared/types";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import {
  getBillImage,
  getBillImageLabel,
} from "../../../shared/utils/theme-photo";
import { BillStatusBadge } from "./bill-status-badge";
import { BillStatusMini } from "./bill-status-mini";
import { BillTag } from "./bill-tag";
import { OppositionNote } from "./opposition-note";
import { ThemePhotoLabel } from "./theme-photo-label";

interface BillCardProps {
  bill: BillWithContent;
}

export function BillCard({ bill }: BillCardProps) {
  const displayTitle = bill.bill_content?.title;
  const summary = bill.bill_content?.summary;
  // 議案の写真が無ければ種別の絵、それも無ければテーマの絵
  const image = getBillImage(bill);
  const imageLabel = image ? getBillImageLabel(image) : null;
  // インタビュー機能が無効なら、受付中の表示は出さない（ページも案内に変わるため）
  const showInterviewBadge =
    siteConfig.features.aiInterview && bill.hasPublicInterview;

  return (
    <Card
      data-difficulty-content
      className="border border-mirai-press-border hover:bg-mirai-press-hover transition-colors relative overflow-hidden max-w-[634px]"
    >
      <div className="flex flex-col">
        {/* 注目バッジエリア */}
        {bill.is_featured && (
          <div
            className={`${image != null ? "absolute" : "relative"} top-3 left-3 z-1`}
          >
            <span className="inline-flex items-center justify-center px-3 py-0.5 text-xs font-medium text-mirai-text bg-mirai-highlight rounded-[20px]">
              <span>注目🔥</span>
            </span>
          </div>
        )}

        {/* サムネイル画像 */}
        {image && (
          <div
            // 種別・テーマの絵は目印なので低くし、題名と要約が早く見えるようにする
            className={`relative w-full ${imageLabel ? "h-32 md:h-44" : "h-52 md:h-65"}`}
          >
            <Image
              src={image.src}
              alt={image.alt}
              fill
              // 種別・テーマの絵は、上下を切らずに全体を見せる
              className={
                imageLabel
                  ? "mirai-line-art bg-mirai-picture object-contain"
                  : "object-cover dark:brightness-75"
              }
              sizes="100vw"
            />
            {imageLabel && (
              <ThemePhotoLabel
                label={imageLabel}
                hidden={image.themePhoto != null}
              />
            )}
          </div>
        )}

        {/* コンテンツエリア */}
        <div className="flex-1">
          <CardHeader>
            <div className="flex flex-col gap-3">
              {/* 読み上げソフトで、議案から議案へ見出しで飛べるようにする */}
              <h3 className="text-2xl/8 font-semibold">
                {displayTitle && <Phrased text={displayTitle} />}
              </h3>
              <div className="flex flex-row gap-4">
                <BillStatusBadge
                  status={bill.status}
                  resultLabel={getResultLabel(bill)}
                  className="w-fit"
                />
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  {bill.published_at && (
                    <time>{formatDateJa(bill.published_at)} 提出</time>
                  )}
                </div>
              </div>
              <BillStatusMini
                status={bill.status}
                resultLabel={getResultLabel(bill)}
                billName={bill.name}
                noCommittee={bill.no_committee}
              />
              <OppositionNote note={bill.opposition_note} />
              <RubySafeLineClamp
                text={summary}
                maxLength={132}
                lineClamp={4}
                className="text-sm leading-relaxed"
              />
              {/* タグ表示 */}
              {(bill.tags.length > 0 || showInterviewBadge) && (
                <div className="flex flex-wrap gap-3">
                  {bill.tags.map((tag) => (
                    <BillTag key={tag.id} tag={tag} />
                  ))}
                  {showInterviewBadge && (
                    <span className="inline-flex items-center justify-center px-3 py-1 text-xs font-medium text-black bg-mirai-light-gradient rounded-full">
                      AIインタビュー受付中
                    </span>
                  )}
                </div>
              )}
            </div>
          </CardHeader>
        </div>
      </div>
    </Card>
  );
}
