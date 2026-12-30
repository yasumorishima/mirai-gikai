import { LayoutList } from "lucide-react";
import type { Route } from "next";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import {
  FACILITIES_PAGE,
  type LookPage,
  ORDINANCES_PAGE,
  WORKS_PAGE,
} from "@/components/look-pages";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { getFacilities } from "@/features/facilities/server/loaders/get-facilities";
import { searchFacilities } from "@/features/facilities/shared/utils/facilities-view";
import { findOrdinances } from "@/features/ordinances/server/loaders/get-ordinances";
import { getWorks } from "@/features/works/server/loaders/get-works";
import { searchWorks } from "@/features/works/shared/utils/works-view";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";

/** 探した言葉が、条例・市の施設・市の工事の一覧にもあるときの行き先（どこにも無ければ出さない） */
export async function OtherPageHits({ query }: { query: string }) {
  // 議案の結果のおまけなので、条例が読めなくても、ほかの行き先は出す
  const ordinances = await findOrdinances(query).catch((e) => {
    console.error("条例を探せませんでした", e);
    return [];
  });
  const hits: { page: LookPage; count: number; href: Route }[] = [
    {
      page: ORDINANCES_PAGE,
      count: ordinances.length,
      href: routes.ordinancesByWord(query),
    },
    {
      page: FACILITIES_PAGE,
      count: searchFacilities(getFacilities(todayInJapan()), query).length,
      href: routes.facilitiesByWord(query),
    },
    {
      page: WORKS_PAGE,
      count: searchWorks(getWorks(), query).length,
      href: routes.worksByWord(query),
    },
  ].filter(({ count }) => count > 0);
  if (hits.length === 0) return null;
  return (
    <nav
      aria-labelledby="other-page-hits"
      className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2 id="other-page-hits" className="text-base font-bold">
        <IconLabel icon={LayoutList}>
          <Phrased text={`「${query}」は、次の一覧にもあります`} />
        </IconLabel>
      </h2>
      <div role="list" className="flex flex-col gap-2">
        {hits.map(({ page: { label, icon: Icon }, count, href }) => (
          <div role="listitem" key={label}>
            <Link
              href={href}
              rel={crawlRel(href)}
              className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 ${PRESS_CLASS}`}
            >
              <Icon
                className="size-6 shrink-0 text-primary-accent"
                aria-hidden
              />
              <span className="min-w-0 flex-1 font-bold">{label}</span>
              <span className="shrink-0 text-sm">{count}件</span>
              <RowArrow />
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}
