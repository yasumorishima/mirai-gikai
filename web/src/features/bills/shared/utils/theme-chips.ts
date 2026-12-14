import type { BillTag } from "../types";

/** 並び順つきのテーマ（tags.featured_priority が並ぶ順） */
export type OrderedTag = BillTag & { featured_priority: number | null };

/** トップと一覧に並べるテーマのボタン */
export type ThemeChip = BillTag & { count: number };

/**
 * テーマごとの公開議案の数を数えてボタンにする。
 * 並び順の無いテーマと、議案がまだ 1 件も無いテーマは出さない。
 *
 * @param tags 並び順つきのテーマ
 * @param links 公開議案とテーマの組（tag_id を 1 件ずつ）
 */
export function toThemeChips(
  tags: readonly OrderedTag[],
  links: readonly { tag_id: string }[]
): ThemeChip[] {
  const counts = new Map<string, number>();
  for (const { tag_id } of links) {
    counts.set(tag_id, (counts.get(tag_id) ?? 0) + 1);
  }
  return tags
    .filter((t) => t.featured_priority !== null)
    .sort(
      (a, b) =>
        (a.featured_priority as number) - (b.featured_priority as number)
    )
    .map((t) => ({ id: t.id, label: t.label, count: counts.get(t.id) ?? 0 }))
    .filter((c) => c.count > 0);
}

/**
 * テーマを決まった順に並べる。順に無いテーマは、元の順のまま後ろに付ける。
 */
export function sortTagsByOrder<T extends { id: string }>(
  tags: readonly T[],
  orderIds: readonly string[]
): T[] {
  const rank = new Map(orderIds.map((id, i) => [id, i]));
  const last = orderIds.length;
  return tags
    .map((tag, i) => ({ tag, i }))
    .sort(
      (a, b) =>
        (rank.get(a.tag.id) ?? last) - (rank.get(b.tag.id) ?? last) || a.i - b.i
    )
    .map(({ tag }) => tag);
}
