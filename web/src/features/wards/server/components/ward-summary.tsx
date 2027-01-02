import {
  Box,
  Building2,
  CalendarDays,
  FileText,
  Hammer,
  type LucideIcon,
  Pointer,
} from "lucide-react";
import type { Route } from "next";
import type { ReactNode } from "react";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { WardMap3d } from "@/features/bills/client/components/ward-map-3d";
import { PhrasedCompactBillCard } from "@/features/bills/server/components/phrased-compact-bill-card";
import { ResultThemesNav } from "@/features/bills/server/components/result-themes-nav";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { YearBar } from "@/features/bills/server/components/year-bars";
import {
  getAllBillWards,
  getWardChips,
  getWards,
} from "@/features/bills/server/loaders/get-bill-wards";
import { getWardThemes } from "@/features/bills/server/loaders/get-ward-themes";
import { getWardYears } from "@/features/bills/server/loaders/get-ward-years";
import { findBills } from "@/features/bills/server/loaders/search-published-bills";
import wardShapes from "@/features/bills/shared/data/ward-shapes.json";
import { formatWardPlace } from "@/features/bills/shared/utils/bill-wards";
import {
  partialYearNote,
  type YearCount,
} from "@/features/bills/shared/utils/year-counts";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { getFacilities } from "@/features/facilities/server/loaders/get-facilities";
import {
  changingFacilities,
  countByKind,
  facilitiesInWard,
  shortFacilityName,
} from "@/features/facilities/shared/utils/facilities-view";
import { formatMan } from "@/features/money/shared/utils/budget-view";
import { WardPlaces } from "@/features/places/server/components/ward-places";
import {
  getWorks,
  getWorksInWard,
} from "@/features/works/server/loaders/get-works";
import { splitWorks } from "@/features/works/shared/utils/works-view";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { formatDateJa } from "@/lib/utils/date";
import { MyWardButton } from "../../client/components/my-ward-button";
import {
  outlinePath,
  outlineViewBox,
  type WardOutline,
} from "../../shared/utils/ward-shape";

const PICK_ID = "wards-pick";
/** 新しい議案を、初めから見せる数 */
const NEW_BILLS = 3;

const SHAPES = wardShapes as WardOutline[];
const VIEW_BOX = outlineViewBox(SHAPES);

/** 「区のまとめ」のページの中身。区を選ぶと、その区の議案・施設・工事をまとめて見せる */
export async function WardSummary({ ward }: { ward?: string }) {
  return (
    // 区が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      wide
      key={ward ?? "none"}
      end={
        <PageShare
          message={
            ward
              ? `${ward}のまとめ（議案・市の施設・工事）`
              : "区のまとめ（議案・市の施設・工事）"
          }
          path={routes.wards(ward)}
        />
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">
            {ward ? `${ward}のまとめ` : "区のまとめ"}
          </h1>
          <p className="leading-relaxed">
            <Phrased
              text={
                ward
                  ? `市会に出された議案と、市会で決めた施設の運営の相手や大きな工事のうち、${ward}に場所があるものです。`
                  : "区を選ぶと、その区の議案、市の施設、市の工事をまとめて見られます。"
              }
            />
          </p>
        </div>
        {ward ? (
          <>
            <WardContents ward={ward} />
            <WardPicker ward={ward} />
          </>
        ) : (
          <>
            <WardPicker />
            <div className="noscript:hidden">
              <WardMap3d chips={getWardChips()} years={await getWardYears()} />
            </div>
          </>
        )}
      </div>
    </PageBody>
  );
}

function WardPicker({ ward }: { ward?: string }) {
  return (
    <nav
      aria-labelledby={PICK_ID}
      className={`flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-4 ${ward ? "print:hidden" : ""}`}
    >
      <h2
        id={PICK_ID}
        tabIndex={-1}
        className="text-lg font-bold outline-hidden"
      >
        <IconLabel icon={Pointer}>
          {ward ? "ほかの区を選ぶ" : "区を選ぶ"}
        </IconLabel>
      </h2>
      <div
        role="list"
        className="grid grid-cols-3 gap-2 md:grid-cols-6 big-text:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] large-font:max-[359px]:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))]"
      >
        {getWards().map((w) => (
          <div role="listitem" key={w} className="flex">
            <Link
              href={routes.wards(w)}
              aria-current={w === ward ? "page" : undefined}
              className={`flex min-h-12 w-full items-center justify-center rounded-xl px-1 py-2 text-[0.9375rem] font-bold ${
                w === ward ? PRESS_SELECTED_CLASS : PRESS_CLASS
              }`}
            >
              <span>{w}</span>
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}

/** 市の中の、その区の場所（見るだけの地図） */
function WardLocator({ ward }: { ward: string }) {
  return (
    <svg
      viewBox={VIEW_BOX}
      aria-hidden="true"
      className="h-auto w-32 max-w-full shrink-0 md:w-44"
    >
      {SHAPES.map((shape) => (
        <path
          key={shape.ward}
          d={outlinePath(shape.rings)}
          vectorEffect="non-scaling-stroke"
          strokeWidth={1}
          className={`stroke-mirai-panel [print-color-adjust:exact] ${
            shape.ward === ward
              ? "fill-primary-accent forced-colors:fill-[Highlight]"
              : "fill-mirai-surface-grouped"
          }`}
        />
      ))}
    </svg>
  );
}

async function WardContents({ ward }: { ward: string }) {
  const today = todayInJapan();
  const billWards = getAllBillWards();
  const [bills, themes, wardYears] = await Promise.all([
    findBills({ ward }, 1),
    getWardThemes(ward),
    getWardYears(),
  ]);
  // 古い年から並べる
  const years = wardYears
    .map((y) => ({ year: y.year, count: y.counts[ward] ?? 0 }))
    .reverse();
  const facilities = facilitiesInWard(getFacilities(today), ward);
  const kinds = countByKind(facilities);
  const changing = changingFacilities(facilities);
  const { ongoing, longTerm } = splitWorks(
    getWorksInWard(getWorks(), ward),
    today
  );
  const works = [...ongoing, ...longTerm];
  const mostKind = Math.max(1, ...kinds.map((k) => k.count));
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-mirai-panel bg-white p-4">
        <WardLocator ward={ward} />
        <dl className="flex min-w-[min(9rem,100%)] flex-1 flex-col gap-2">
          <Count label="議案" count={bills.total} />
          <Count label="運営をまかせる施設" count={facilities.length} />
          <Count label="大きな工事など" count={works.length} />
        </dl>
      </div>

      <MyWardButton ward={ward} />

      {/* 広い画面では左右の 2 列。何をどちらに置くかは決めておく（columns だと、畳みを開いたときに中身が左右へ飛ぶ） */}
      <div className="flex flex-col gap-6 wide:grid wide:grid-cols-2 wide:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <Section icon={FileText} id="ward-bills" heading="新しい議案">
            {bills.total === 0 ? (
              <p>この区の議案は、まだありません。</p>
            ) : (
              <>
                <div role="list" className="flex flex-col gap-3">
                  {bills.bills.slice(0, NEW_BILLS).map((bill) => (
                    <div role="listitem" key={bill.id}>
                      <PhrasedCompactBillCard
                        bill={bill}
                        place={formatWardPlace(
                          billWards[bill.id] ?? [ward],
                          ward
                        )}
                      />
                    </div>
                  ))}
                </div>
                <MoreLink href={routes.searchByWard(ward)}>
                  {`${ward}の議案を全部見る（${bills.total}件）`}
                </MoreLink>
                <p className="text-sm leading-relaxed">
                  <Phrased
                    text={`${ward}に場所があるものだけです。市の全体にかかる議案（条例や予算など）は、入っていません。`}
                  />
                </p>
                <MoreLink href={routes.search()}>市の全体の議案を探す</MoreLink>
              </>
            )}
          </Section>

          <Section icon={Box} id="ward-places" heading="立体で見る場所">
            <WardPlaces ward={ward} />
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <WardYearsChart ward={ward} years={years} />

          <ResultThemesNav
            heading="この区の議案のテーマ"
            themes={themes}
            hrefOf={(id) => routes.searchFiltered({ ward, tag: id })}
          />

          <Section
            icon={Building2}
            id="ward-facilities"
            heading="運営をまかせる市の施設"
          >
            <p className="text-sm leading-relaxed">
              <Phrased text="市に代わって、会社や団体が運営する施設です。これから始まる施設も入っています。図書館など、市が自分で運営する施設は入っていません。" />
            </p>
            <dl className="flex flex-col gap-2 text-sm">
              {kinds.map(({ kind, label, count }) => (
                <div
                  key={kind}
                  className="grid grid-cols-[9.5rem_1fr] items-center gap-x-3 big-text:grid-cols-1"
                >
                  <dt>{label}</dt>
                  <dd className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                      style={{ width: `${(count / mostKind) * 70}%` }}
                    />
                    <span className="whitespace-nowrap font-bold">{`${count}件`}</span>
                  </dd>
                </div>
              ))}
            </dl>
            {changing.length > 0 && (
              <Fold
                id="ward-changing"
                heading="これから相手の名前が変わる施設"
                gist={`${changing.length}件・いまと次の相手`}
              >
                {changing.map(({ name, now, next }) => (
                  <RowLink
                    key={name}
                    href={routes.billDetail(next.billId)}
                    title={shortFacilityName(name)}
                    notes={[
                      `いま：${now.manager}`,
                      `次：${next.manager}${next.from ? `（${formatDateJa(next.from)}から）` : ""}`,
                    ]}
                  />
                ))}
              </Fold>
            )}
            <MoreLink href={routes.facilitiesOfWard(ward)}>
              {`${ward}の施設を全部見る（${facilities.length}件）`}
            </MoreLink>
          </Section>

          <Section icon={Hammer} id="ward-works" heading="市の工事など">
            {works.length === 0 ? (
              <p className="text-sm leading-relaxed">
                <Phrased text="市会で契約を決めた大きな工事で、これから期限が来るものは、いまはありません。" />
              </p>
            ) : (
              <div role="list" className="flex flex-col gap-2">
                {works.map((work) => (
                  <RowLink
                    key={work.billId}
                    href={routes.billDetail(work.billId)}
                    title={work.title}
                    notes={[
                      `${formatMan(work.yen)}・${
                        work.until
                          ? `${formatDateJa(work.until)}まで`
                          : "期限の日付は未定"
                      }`,
                    ]}
                  />
                ))}
              </div>
            )}
            <MoreLink href={routes.worksOfWard(ward)}>
              期限が過ぎた工事も見る
            </MoreLink>
          </Section>
        </div>
      </div>
    </>
  );
}

/** その区の議案の数を、年ごとの棒で見せる。押すと、その年の一覧へ */
function WardYearsChart({
  ward,
  years,
}: {
  ward: string;
  years: readonly YearCount[];
}) {
  if (years.filter((y) => y.count > 0).length < 2) return null;
  const max = Math.max(...years.map((y) => y.count));
  const note = partialYearNote([...years], Number(todayInJapan().slice(0, 4)));
  return (
    <Section icon={CalendarDays} id="ward-years" heading="年ごとの議案の数">
      <p className="text-sm">
        <Phrased text="年を押すと、その年の議案の一覧へ移ります。" />
      </p>
      <div
        role="list"
        className="relative flex items-stretch gap-1 overflow-x-auto"
      >
        {years.map((y) => (
          <div
            role="listitem"
            key={y.year}
            className="flex min-w-7 flex-1 big-text:min-w-[1.75rem]"
          >
            {y.count > 0 ? (
              <Link
                href={routes.searchFiltered({ ward, year: y.year }) as Route}
                rel={crawlRel(routes.searchFiltered({ ward, year: y.year }))}
                className={`flex w-full flex-col overflow-hidden rounded-lg pt-1 ${PRESS_CLASS}`}
              >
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
      {note && (
        <p className="text-sm">
          <Phrased text={note} />
        </p>
      )}
    </Section>
  );
}

function Count({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-mirai-border pb-1 last:border-0">
      <dt className="text-sm">
        <Phrased text={label} />
      </dt>
      <dd className="ml-auto text-xl font-bold">{`${count}件`}</dd>
    </div>
  );
}

function Section({
  id,
  icon,
  heading,
  children,
}: {
  id: string;
  icon: LucideIcon;
  heading: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2 id={id} className="text-lg font-bold">
        <IconLabel icon={icon}>{heading}</IconLabel>
      </h2>
      {children}
    </section>
  );
}

function Fold({
  id,
  heading,
  gist,
  children,
}: {
  id: string;
  heading: string;
  gist: string;
  children: ReactNode;
}) {
  return (
    <details id={id} className="rounded-xl border border-mirai-panel">
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h3 className="text-base font-bold">
          <Phrased text={heading} />
        </h3>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased text={gist} />
        </span>
      </summary>
      <div role="list" className="flex flex-col gap-2 px-3 pb-3">
        {children}
      </div>
    </details>
  );
}

function RowLink({
  href,
  title,
  notes,
}: {
  href: string;
  title: string;
  notes: readonly string[];
}) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div role="listitem">
      <Link
        href={href as Route}
        rel={crawlRel(href)}
        className={`flex min-h-12 break-inside-avoid items-center gap-3 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-bold leading-snug">
            <Phrased text={title} />
          </span>
          {notes.map((note) => (
            <span key={note} className="text-sm">
              <Phrased text={note} />
            </span>
          ))}
        </span>
        <RowArrow />
      </Link>
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href as Route}
      rel={crawlRel(href)}
      className="flex min-h-11 items-center self-start text-base font-bold text-primary-accent underline underline-offset-4 print:hidden"
    >
      <span>
        <Phrased text={children} />
      </span>
    </Link>
  );
}
