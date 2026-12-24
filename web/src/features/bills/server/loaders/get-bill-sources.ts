import "server-only";
import {
  type BillSources,
  findBillSources,
} from "../../shared/utils/bill-sources";

/**
 * 議案のもとの資料（リポジトリの定例会の JSON から）。
 *
 * 定例会ごとに分けて読むので、開いた議案の定例会の分だけで済む。
 * データの無い定例会・番号の合わない議案は null（欄を出さない）。
 */
export async function getBillSources(
  sessionSlug: string | null | undefined,
  billNumber: string | null | undefined
): Promise<BillSources | null> {
  if (!sessionSlug || !/^[a-z0-9-]+$/.test(sessionSlug)) return null;
  const file = await import(
    `../../../../../../data/yokohama/sessions/${sessionSlug}.json`
  ).catch(() => null);
  return file ? findBillSources(file.default, billNumber) : null;
}
