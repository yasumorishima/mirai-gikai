import { MapPin } from "lucide-react";
import type { Route } from "next";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import type { WardChip } from "../../shared/utils/bill-wards";

/** 区ごとの議案の数え方 */
export const WARD_NOTE =
  "要約に場所（施設・工事・道路など）の区が書かれた議案だけです。市の全体にかかる議案は入っていません。";

interface WardChipNavProps {
  chips: WardChip[];
  /** いま見ている区（区の一覧のページで色を変える） */
  activeWard?: string;
  heading?: string;
  /** 数の数え方。渡さなければ、議案の説明 */
  note?: string;
  /** 押したときの行き先。渡さなければ、その区の議案の一覧 */
  hrefOf?: (ward: string) => string;
}

/**
 * 区のボタン（18 区）。数が多いので、いつも畳んでおく。
 */
export function WardChipNav({
  chips,
  activeWard,
  heading = "住んでいる区で探す",
  note = WARD_NOTE,
  hrefOf = routes.searchByWard,
}: WardChipNavProps) {
  if (chips.length === 0) return null;
  return (
    <nav aria-label={heading}>
      {/* 見出しが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない） */}
      <details key={heading}>
        <summary className={FOLD_SUMMARY_CLASS}>
          <IconLabel icon={MapPin}>{heading}</IconLabel>
          <FoldMark />
        </summary>
        <p className="mb-2 text-sm text-mirai-text-secondary">{note}</p>
        <WardChipList chips={chips} activeWard={activeWard} hrefOf={hrefOf} />
      </details>
    </nav>
  );
}

/**
 * 区のボタンの並び。
 * 1 件も無い区は押せない文字にする（押しても空の一覧になるだけなので）。
 */
export function WardChipList({
  chips,
  activeWard,
  hrefOf = routes.searchByWard,
  dense = false,
}: Pick<WardChipNavProps, "chips" | "activeWard" | "hrefOf"> & {
  /** スマホの幅で 3 つずつ並べる（トップの箱の中） */
  dense?: boolean;
}) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div
      role="list"
      className={`grid gap-2 ${
        dense
          ? "grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]"
          : "grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]"
      }`}
    >
      {chips.map(({ ward, count }) => {
        const active = ward === activeWard;
        const box =
          "flex min-h-12 w-full flex-col justify-center gap-0.5 rounded-xl px-3 py-2 text-[0.9375rem] font-bold leading-snug";
        return (
          <div role="listitem" key={ward} className="flex">
            {count === 0 ? (
              <span
                className={`${box} border border-dashed border-mirai-border text-mirai-text-secondary`}
              >
                <span className="whitespace-nowrap">{ward}</span>
                <span className="text-sm font-medium">ありません</span>
              </span>
            ) : (
              <Link
                href={hrefOf(ward) as Route}
                rel={crawlRel(hrefOf(ward))}
                aria-current={active ? "page" : undefined}
                className={`${box} ${
                  active ? PRESS_SELECTED_CLASS : PRESS_CLASS
                }`}
              >
                <span className="whitespace-nowrap">{ward}</span>
                <span className="text-sm font-medium">{count}件</span>
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
