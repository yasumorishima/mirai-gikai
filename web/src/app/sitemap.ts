import type { MetadataRoute } from "next";
import {
  getWardChips,
  getWards,
} from "@/features/bills/server/loaders/get-bill-wards";
import { getSitemapBills } from "@/features/bills/server/loaders/get-sitemap-bills";
import { getThemeChips } from "@/features/bills/server/loaders/get-theme-chips";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";
import { buildSitemapEntries } from "@/lib/seo/sitemap-entries";

// ビルドのときには DB を読まない（読めないとビルドが止まるため）
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [bills, sessions, themes] = await Promise.all([
    getSitemapBills(),
    getAllCouncilSessions(),
    // テーマが読めなくても、議案は載せる
    getThemeChips().catch(() => []),
  ]);
  return buildSitemapEntries(
    env.webUrl,
    {
      bills,
      sessions,
      pages: [
        routes.search(),
        routes.schedule(),
        routes.upcomingChanges(),
        routes.years(),
        routes.sessions(),
        routes.words(),
        routes.themes(),
        routes.guide(),
        routes.money(),
        routes.works(),
        routes.places(),
        routes.city3d(),
        routes.facilities(),
        routes.wards(),
        routes.petitions(),
        routes.ordinances(),
        routes.factions(),
        ...getWards().map((ward) => routes.wards(ward)),
        routes.faq(),
        routes.languages(),
        ...themes.map((theme) => routes.searchByTag(theme.id)),
        ...getWardChips()
          .filter((chip) => chip.count > 0)
          .map((chip) => routes.searchByWard(chip.ward)),
      ],
    },
    new Date()
  );
}
