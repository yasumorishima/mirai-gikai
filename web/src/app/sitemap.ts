import type { MetadataRoute } from "next";
import { getBills } from "@/features/bills/server/loaders/get-bills";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { env } from "@/lib/env";
import { buildSitemapEntries } from "@/lib/seo/sitemap-entries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [bills, sessions] = await Promise.all([
    getBills(),
    getAllCouncilSessions(),
  ]);
  return buildSitemapEntries(env.webUrl, bills, sessions, new Date());
}
