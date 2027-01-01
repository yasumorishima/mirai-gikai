import { compareJa } from "@/lib/utils/compare-ja";

type TagRow = {
  id: string;
  label: string;
  /** テーマのボタンの並び（tags.featured_priority）。無いものは後ろ */
  featured_priority?: number | null;
};

type BillTag = {
  bill_id: string;
  tags: TagRow | null;
};

/**
 * 1 つの議案のテーマを、テーマのボタンと同じ順（featured_priority、同じなら名前）に並べる。
 * bills_tags には順が無く、読むたびに並びが変わりうるため。返すのは id と label だけ
 */
export function sortTagsByPriority(
  tags: (TagRow | null)[]
): Array<{ id: string; label: string }> {
  return tags
    .filter((t): t is TagRow => t !== null)
    .sort((a, b) => {
      const pa = a.featured_priority ?? Number.POSITIVE_INFINITY;
      const pb = b.featured_priority ?? Number.POSITIVE_INFINITY;
      return pa !== pb ? pa - pb : compareJa(a.label, b.label);
    })
    .map(({ id, label }) => ({ id, label }));
}

/**
 * bill_idごとにタグをグループ化する（それぞれテーマのボタンの順に並べる）
 */
export function groupTagsByBillId(
  billTags: BillTag[]
): Map<string, Array<{ id: string; label: string }>> {
  const grouped = new Map<string, TagRow[]>();
  for (const bt of billTags) {
    if (!bt.tags) continue;
    grouped.set(bt.bill_id, [...(grouped.get(bt.bill_id) ?? []), bt.tags]);
  }
  return new Map(
    [...grouped].map(([billId, tags]) => [billId, sortTagsByPriority(tags)])
  );
}
