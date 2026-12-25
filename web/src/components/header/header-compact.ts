/** 上の帯を細くするかどうかと、向きを変えたか見るための位置 */
export type CompactState = { compact: boolean; anchorY: number };

/** ページの上のほうでは細くしない（開いてすぐは、切り替えのスイッチを必ず見せる） */
export const COMPACT_TOP_PX = 160;
/** これだけ同じ向きに動いたら、読み進めている・戻っているとみなす（指のふるえでは動かさない） */
export const COMPACT_MOVE_PX = 32;

/**
 * 下へ読み進めたら細くし、上へ戻したら元に戻す。
 *
 * @param y 今の位置。ページの端を越えて引っぱったときの分は、呼ぶ側で除いておく
 */
export function nextCompact(
  { compact, anchorY }: CompactState,
  y: number
): CompactState {
  if (y <= COMPACT_TOP_PX) return { compact: false, anchorY: y };
  // 今の向きに進んでいる間は、折り返しを測る位置も一緒に進める
  if (compact ? y >= anchorY : y <= anchorY) return { compact, anchorY: y };
  return Math.abs(y - anchorY) >= COMPACT_MOVE_PX
    ? { compact: !compact, anchorY: y }
    : { compact, anchorY };
}
