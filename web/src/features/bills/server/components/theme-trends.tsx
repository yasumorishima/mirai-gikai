import { ChevronRight, Pointer } from "lucide-react";
import type { Route } from "next";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { ThemeLabelText } from "../../client/components/theme-label-text";
import { splitThemeLabel } from "../../shared/utils/theme-label";
import {
  buildThemeTrends,
  type ThemeTrend,
} from "../../shared/utils/theme-trends";
import { billYearsOf } from "../../shared/utils/ward-years";
import { mostYearNote, partialYearNote } from "../../shared/utils/year-counts";
import { getBillFacts, getThemeTags } from "../loaders/get-bill-facts";
import { YearBar } from "./year-bars";

/** 「テーマの移り変わり」のページの中身。どのテーマの棒も同じ物差しで描く */
export async function ThemeTrends() {
  const [bills, tags, sessions] = await Promise.all([
    getBillFacts(),
    getThemeTags(),
    getAllCouncilSessions(),
  ]);
  const trends = buildThemeTrends(bills, tags, billYearsOf(bills, sessions));
  const max = Math.max(
    1,
    ...trends.flatMap((t) => t.years.map((y) => y.count))
  );
  const note = partialYearNote(
    trends[0]?.years ?? [],
    Number(todayInJapan().slice(0, 4))
  );
  return (
    <PageBody
      wide
      end={
        <PageShare
          message="テーマの移り変わり（議案の数）"
          path={routes.themes()}
        />
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">テーマの移り変わり</h1>
          <p className="leading-relaxed">
            <Phrased text="テーマごとに、議案の数を年で並べました。どの棒も同じ物差しなので、テーマどうしでも見くらべられます。" />
          </p>
          <p className="flex items-center gap-2 rounded-2xl border border-mirai-panel bg-white px-4 py-3 text-base font-bold print:hidden">
            <Pointer
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden="true"
            />
            <span>
              <Phrased text="年を押すと、その年の議案を見られます" />
            </span>
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 wide:grid-cols-3">
          {trends.map((trend) => (
            <ThemeTrendCard key={trend.id} trend={trend} max={max} />
          ))}
        </div>
        <p className="text-sm leading-relaxed text-mirai-text">
          <Phrased
            text={`${note}1つの議案に、テーマが2つ以上付いていることがあります。テーマは、このサイトで付けたものです。`}
          />
        </p>
      </div>
    </PageBody>
  );
}

function ThemeTrendCard({ trend, max }: { trend: ThemeTrend; max: number }) {
  const { text } = splitThemeLabel(trend.label);
  const headingId = `theme-${trend.id}`;
  const yearHref = (year: number) =>
    routes.searchFiltered({ tag: trend.id, year });
  return (
    <section
      aria-labelledby={headingId}
      className="flex break-inside-avoid flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <Link
        href={routes.searchByTag(trend.id) as Route}
        className="flex min-h-11 flex-wrap items-center justify-between gap-x-2"
      >
        <h2 id={headingId} className="text-lg font-bold">
          <ThemeLabelText label={trend.label} />
        </h2>
        <span className="ml-auto flex items-center text-sm font-bold text-primary-accent underline underline-offset-4">
          <span>全部の{trend.total.toLocaleString()}件</span>
          <ChevronRight className="size-4 shrink-0" aria-hidden />
        </span>
      </Link>
      <div
        role="list"
        className="relative flex items-stretch gap-0.5 overflow-x-auto"
      >
        {trend.years.map((y) => (
          <div
            role="listitem"
            key={y.year}
            className="flex min-w-[1.6rem] flex-1"
          >
            {y.count > 0 ? (
              <Link
                href={yearHref(y.year) as Route}
                rel={crawlRel(yearHref(y.year))}
                className="flex w-full flex-col overflow-hidden rounded-lg border border-mirai-press-border bg-mirai-press pt-1 transition-colors hover:bg-mirai-press-hover"
              >
                <span className="sr-only">{text}</span>
                <YearBar {...y} max={max} short />
              </Link>
            ) : (
              <span className="flex w-full flex-col rounded-lg border border-dashed border-mirai-border pt-1">
                <YearBar {...y} max={max} short />
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="min-h-5 text-sm">
        <Phrased text={mostYearNote(trend.years)} />
      </p>
    </section>
  );
}
