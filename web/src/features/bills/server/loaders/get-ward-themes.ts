import "server-only";
import { countThemes } from "../../shared/utils/ward-themes";
import type { YearCount } from "../../shared/utils/year-counts";
import { getBillFacts, getThemeTags } from "./get-bill-facts";
import { getAllBillWards } from "./get-bill-wards";
import { getWardBillYears } from "./get-ward-years";

/** 区の公開議案の、テーマごとの数。year（西暦）を渡すと、その年の分だけ */
export async function getWardThemes(ward: string, year?: number) {
  const [bills, tags, years] = await Promise.all([
    getBillFacts(),
    getThemeTags(),
    year ? getWardBillYears() : null,
  ]);
  const billWards = getAllBillWards();
  return countThemes(
    bills.filter(
      (b) => billWards[b.id]?.includes(ward) && (!years || years[b.id] === year)
    ),
    tags
  );
}

/** 区のそのテーマの議案の、年ごとの数（years の年に合わせる。無い年は 0 件） */
export async function getWardThemeYears(
  ward: string,
  themeId: string,
  years: readonly YearCount[]
): Promise<YearCount[]> {
  const counts = await Promise.all(
    years.map(({ year }) => getWardThemes(ward, year))
  );
  return years.map(({ year }, i) => ({
    year,
    count: counts[i].find((t) => t.id === themeId)?.count ?? 0,
  }));
}

/** そのテーマの公開議案の id */
export async function getBillIdsOfTheme(
  tagId: string
): Promise<ReadonlySet<string>> {
  return new Set(
    (await getBillFacts())
      .filter((b) => b.tags.some((t) => t.id === tagId))
      .map((b) => b.id)
  );
}
