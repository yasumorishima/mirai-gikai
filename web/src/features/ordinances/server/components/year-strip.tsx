import { stripBars, stripLabelXs } from "../../shared/utils/year-strip";

/** 1 年ぶんの幅と、棒の下の線の高さ */
const STEP = 36;
const BASE = 28;

/**
 * 年ごとの議案の数の小さな棒（行の中に置く飾り。数は文字でも出す）。
 * 一覧に百以上並ぶので、要素を増やさないよう 1 つの図にする
 */
export function YearStrip({
  years,
  counts,
}: {
  /** 並べる年（西暦・古い年が先） */
  years: readonly number[];
  counts: ReadonlyMap<number, number>;
}) {
  const width = years.length * STEP;
  return (
    <svg
      viewBox={`0 0 ${width} 42`}
      className="w-full max-w-72 fill-current"
      aria-hidden="true"
    >
      <path
        d={stripBars(
          years.map((year) => counts.get(year) ?? 0),
          STEP,
          BASE
        )}
        className="fill-mirai-mark [print-color-adjust:exact]"
      />
      <path d={`M0 ${BASE}h${width}`} className="stroke-mirai-press-border" />
      <text x={stripLabelXs(years.length, STEP)} y="40" fontSize="12">
        {years.map((year) => String(year).slice(2)).join("")}
      </text>
    </svg>
  );
}
