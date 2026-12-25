export type ThemeCount = {
  id: string;
  label: string;
  count: number;
  /** count のうち、採択された請願の数（請願だけを数えたとき） */
  adopted?: number;
};

/** 議案のテーマごとの数（多い順。同じ数ならテーマの並びの順。無いテーマは出さない） */
export function countThemes(
  bills: readonly { tags: readonly { id: string }[] }[],
  tags: readonly { id: string; label: string }[]
): ThemeCount[] {
  return tags
    .map(({ id, label }) => ({
      id,
      label,
      count: bills.filter((b) => b.tags.some((t) => t.id === id)).length,
    }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
}
