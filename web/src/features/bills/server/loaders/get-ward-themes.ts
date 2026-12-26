import "server-only";
import { countThemes } from "../../shared/utils/ward-themes";
import { getBillFacts, getThemeTags } from "./get-bill-facts";
import { getAllBillWards } from "./get-bill-wards";

/** 区の公開議案の、テーマごとの数 */
export async function getWardThemes(ward: string) {
  const [bills, tags] = await Promise.all([getBillFacts(), getThemeTags()]);
  const billWards = getAllBillWards();
  return countThemes(
    bills.filter((b) => billWards[b.id]?.includes(ward)),
    tags
  );
}
