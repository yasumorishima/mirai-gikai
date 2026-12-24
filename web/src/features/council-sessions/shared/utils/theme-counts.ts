import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";

type Tag = { id: string; label: string };

export type ThemeCount = { tag: Tag; count: number };

/** テーマごとの議案の数（並びは tags のまま。0 件も残す） */
export function countThemes(
  items: readonly { tags: readonly { id: string }[] }[],
  tags: readonly Tag[]
): ThemeCount[] {
  return tags.map((tag) => ({
    tag,
    count: items.filter((item) => item.tags.some((t) => t.id === tag.id))
      .length,
  }));
}

/**
 * 畳んだままでも、何の多い回かが分かる一言（「いちばん多いのは」に続ける）。
 * 同じ数で並んだら 2 つまで名前を出し、3 つ以上なら出さない。
 */
export function mostThemeNote(counts: readonly ThemeCount[]): string | null {
  const max = Math.max(0, ...counts.map((c) => c.count));
  const top = counts.filter((c) => c.count === max);
  if (max === 0 || counts.length < 2 || top.length > 2) return null;
  const names = top.map((c) => `「${splitThemeLabel(c.tag.label).text}」`);
  return `${names.join("と")}の${top.length > 1 ? "各" : ""}${max}件`;
}
