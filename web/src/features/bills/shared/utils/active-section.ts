/** 目次の見出しの、いまの画面の上からの位置（px） */
export type SectionTop = { id: string; top: number };

/**
 * いま読んでいる見出し。上から line（ヘッダーの下）までに来ている、いちばん下の見出し。
 * まだどれも来ていなければ null。ページの終わりまで送ったら、最後の見出し
 * （下の欄は短く、上まで来ないため）。
 */
export function activeSectionId(
  tops: readonly SectionTop[],
  line: number,
  atBottom: boolean
): string | null {
  if (atBottom) return tops.at(-1)?.id ?? null;
  return tops.filter((s) => s.top <= line).at(-1)?.id ?? null;
}
