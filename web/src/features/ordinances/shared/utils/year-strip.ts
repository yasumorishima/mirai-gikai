/** これより多い年は、同じ高さにする */
const MAX = 5;

/** 数を高さにした棒を、1 本の線の形（path の d）で返す。0 の年は描かない */
export const stripBars = (
  counts: readonly number[],
  /** 1 年ぶんの幅 */
  step: number,
  /** 棒の下の線の高さ */
  base: number
): string =>
  counts
    .map((count, i) => {
      if (count === 0) return "";
      const height = Math.round((Math.min(count, MAX) / MAX) * (base - 2));
      const gap = Math.round(step * 0.22);
      return `M${step * i + gap} ${base}v-${height}h${step - gap * 2}v${height}z`;
    })
    .join("");

/** 2 けたの数字を年の真ん中に置くための、1 字ごとの左の位置 */
export const stripLabelXs = (years: number, step: number): string =>
  Array.from({ length: years }, (_, i) => {
    const middle = step * i + step / 2;
    return `${middle - 7} ${middle}`;
  }).join(" ");
