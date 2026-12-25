import "server-only";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getAdoptedPetitionIds } from "@/features/council-sessions/server/loaders/get-session-results";
import type { SearchKind } from "../../shared/utils/search-kinds";
import { countThemes, type ThemeCount } from "../../shared/utils/ward-themes";
import { billYearsOf } from "../../shared/utils/ward-years";
import type { YearCount } from "../../shared/utils/year-counts";
import { getBillFacts, getThemeTags } from "./get-bill-facts";
import { getBillsOfKind } from "./get-bill-kinds";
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

/** その種類の公開議案の、テーマごとの数。year（西暦）を渡すと、その年の分だけ */
export async function getKindThemes(
  kind: SearchKind,
  year?: number
): Promise<ThemeCount[]> {
  const [bills, tags, sessions] = await Promise.all([
    getBillsOfKind(kind),
    getThemeTags(),
    getAllCouncilSessions(),
  ]);
  const years = billYearsOf(bills, sessions);
  const own = bills.filter((b) => !year || years[b.id] === year);
  // 全部に付いているテーマ（予算の議案の「予算・税・料金」など）は、押しても絞れないので出さない
  const inAll = countThemes(bills, tags)
    .filter(({ count }) => count === bills.length)
    .map(({ id }) => id);
  const themes = countThemes(own, tags).filter((t) => !inAll.includes(t.id));
  if (kind !== "petition") return themes;
  const adoptedIds = getAdoptedPetitionIds();
  const adopted = countThemes(
    own.filter((b) => adoptedIds.has(b.id)),
    tags
  );
  return themes.map((theme) => ({
    ...theme,
    adopted: adopted.find((t) => t.id === theme.id)?.count ?? 0,
  }));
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
