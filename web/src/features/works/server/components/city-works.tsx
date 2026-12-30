import {
  Box,
  Building2,
  CalendarClock,
  Hammer,
  Handshake,
  HeartHandshake,
  History,
  Landmark,
  type LucideIcon,
  Map as MapIcon,
  Pointer,
  Recycle,
  School,
  Search,
  Ship,
  ShoppingBasket,
  Signpost,
  Siren,
} from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import { FoldCard } from "@/components/fold-card";
import { FoldGroup } from "@/components/fold-group";
import {
  FOLD_SUMMARY_CLASS,
  FOLD_SUMMARY_GIST_CLASS,
  FoldMark,
} from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RestFold } from "@/components/rest-fold";
import { RowArrow } from "@/components/row-arrow";
import { ROW_LIST_CLASS } from "@/components/row-list";
import { TextLink } from "@/components/text-link";
import { WardChipNav } from "@/features/bills/client/components/ward-chip-nav";
import { PageSearchForm } from "@/features/bills/server/components/page-search-form";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import {
  getBillWards,
  getWards,
} from "@/features/bills/server/loaders/get-bill-wards";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import {
  formatMan,
  formatOku,
} from "@/features/money/shared/utils/budget-view";
import { TimingMark } from "@/features/places/shared/components/timing-mark";
import { smallPicture } from "@/features/places/shared/utils/place-timing";
import { findPlace, SHAPES } from "@/features/places/shared/utils/places";
import { Phrased } from "@/lib/phrase/phrased";
import { routes, WORKS_LIST_ANCHOR, workAnchor } from "@/lib/routes";
import { formatDateJa } from "@/lib/utils/date";
import {
  describeRemaining,
  groupByYear,
  type KindTotal,
  searchWorks,
  splitWorks,
  totalByKind,
  type Work,
  type WorkKind,
  workKindLabel,
} from "../../shared/utils/works-view";
import { getWorksInWard } from "../loaders/get-works";
import { DeadlineYears, worksYearId } from "./deadline-years";

const KINDS_ID = "works-kinds";
const SEARCH_ID = "works-search";
const WARDS_ID = "works-wards";
const LIST_ID = WORKS_LIST_ANCHOR;
/** 1 つの年で、初めから見せる工事の数 */
const FIRST = 6;

const KIND_ICONS: Record<WorkKind, LucideIcon> = {
  school: School,
  road: Signpost,
  town: MapIcon,
  port: Ship,
  home: Building2,
  waste: Recycle,
  rescue: Siren,
  welfare: HeartHandshake,
  culture: Landmark,
  market: ShoppingBasket,
  other: Hammer,
};

const yearLabel = (year: number | null) =>
  year === null
    ? "期限の日付が決まっていないもの"
    : withWesternYear(`令和${year === 2019 ? "元" : year - 2018}年`);

/** 「市の工事」のページの中身。市会で決めた大きな工事を、いまの額と期限で見せる */
export function CityWorks({
  works,
  kind,
  ward,
  query,
  today,
}: {
  works: readonly Work[];
  /** 打った言葉。無しは空 */
  query: string;
  /** 絞っている種類 */
  kind?: WorkKind;
  /** 絞っている区 */
  ward?: string;
  today: string;
}) {
  const all = splitWorks(works, today);
  const totals = totalByKind(all.ongoing);
  const { ongoing, past, longTerm } = splitWorks(
    query
      ? searchWorks(works, query)
      : ward
        ? getWorksInWard(works, ward)
        : kind
          ? works.filter((w) => w.kind === kind)
          : works,
    today
  );
  const years = groupByYear(ongoing);
  const pastYears = groupByYear(past);
  const pastCountIn = (year: number | null) =>
    pastYears.find((y) => y.year === year)?.works.length ?? 0;
  const found = ongoing.length + longTerm.length + past.length;
  // 言葉で探したときは全部見せる。残りが 1 件だけなら、畳んでも短くならない
  const firstOf = (works: readonly Work[]) =>
    query || works.length <= FIRST + 1 ? works.length : FIRST;
  // 探した言葉の工事が、畳んだ中にしか無いときは、開いておく
  const openRest = query !== "" && ongoing.length === 0;
  const what = query
    ? `「${query}」の工事`
    : ward
      ? `${ward}の工事`
      : kind
        ? `${workKindLabel(kind)}の工事`
        : "工事";
  return (
    // 種類が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      wide
      key={`${query}:${ward ?? kind}`}
      end={
        <>
          {/* 言葉で探して何も無いときは、人に送る物が無い */}
          {(!query || found > 0) && (
            <PageShare
              message={`${what === "工事" ? "市の工事" : what}の、いまの金額と期限`}
              path={
                query
                  ? routes.worksByWord(query)
                  : ward
                    ? routes.worksOfWard(ward)
                    : routes.works(kind)
              }
            />
          )}
          <FoldCard
            id="works-notes"
            heading="この一覧の作り方"
            gist="載せているものと、いない工事"
            level={3}
            size="lg"
          >
            <ul className="flex list-disc flex-col gap-1 pr-1 pl-6 text-sm leading-relaxed">
              <li>
                令和元年の第2回定例会からあとに、市会で契約を決めたものです。それより前に決めた工事は、あとで金額が変わっていても載せていません。
              </li>
              <li>
                工事は、予定の額が6億円以上のものを市会で決めます。それより小さい工事と、はじめは小さくて、あとから市会にかかった工事は載せていません。
              </li>
              <li>
                金額と期限は、そのあと市会に出された「契約の変更」の議案と報告に合わせて直しています。市会に出される前の変更は、入っていません。
              </li>
              <li>
                1つの建物でも、建物・電気・空調などで契約が分かれていることがあります。小さい分は市会にかからないので、足しても全部の費用にはなりません。
              </li>
              <li>種類は、議案の名前から、このサイトで分けました。</li>
            </ul>
          </FoldCard>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">市の工事</h1>
          <p className="leading-relaxed">
            <Phrased text="学校の建て替えや道路づくりなど、市会で契約を決めた大きな工事です。いまの金額と、いつまでの工事かが分かります。" />
          </p>
          <TextLink href={routes.places()}>
            立体で見られる建物と工事の一覧
          </TextLink>
        </div>

        <section
          aria-labelledby={SEARCH_ID}
          className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
        >
          <h2
            id={SEARCH_ID}
            tabIndex={-1}
            className="text-lg font-bold outline-hidden"
          >
            <IconLabel icon={Search}>工事を探す</IconLabel>
          </h2>
          <PageSearchForm
            id="work-q"
            action={routes.works()}
            label="建物や道の名前（例：小学校、斎場、ふ頭）"
            title="探したい言葉を入れてください"
            query={query}
          />
        </section>

        <div className="flex flex-col gap-6 wide:grid wide:grid-cols-2 wide:items-start wide:[&>:only-child]:col-span-2 wide:grid-rows-[auto_1fr]">
          {/* 図は市の全体の数なので、区や言葉で絞っているあいだは出さない */}
          {!ward && !query && (
            <KindNav
              totals={totals}
              longTermCount={all.longTerm.length}
              kind={kind}
            />
          )}

          <div
            id={WARDS_ID}
            tabIndex={-1}
            className="rounded-2xl border border-mirai-panel bg-white p-4 outline-hidden"
          >
            <WardChipNav
              heading={ward ? "ほかの区で探す" : "区で探す"}
              note="要約に場所の区が書かれた契約だけです。期限が過ぎたものも数えています。"
              chips={getWards().map((w) => ({
                ward: w,
                count: getWorksInWard(works, w).length,
              }))}
              activeWard={ward}
              hrefOf={(w) => `${routes.worksOfWard(w)}#${LIST_ID}`}
            />
            {(ward || query) && (
              <Link
                href={`${routes.works()}#${LIST_ID}` as Route}
                className="flex min-h-11 items-center self-start text-base font-bold text-primary-accent underline underline-offset-4"
              >
                <span>市の全体の工事を見る</span>
              </Link>
            )}
          </div>

          <DeadlineYears
            ongoing={ongoing}
            past={past}
            longTermCount={longTerm.length}
            thisYear={Number(today.slice(0, 4))}
          />
        </div>

        <section aria-labelledby={LIST_ID} className="flex flex-col gap-3">
          <h2
            id={LIST_ID}
            tabIndex={-1}
            className="text-lg font-bold outline-hidden"
          >
            <IconLabel icon={CalendarClock}>
              <Phrased
                text={
                  query
                    ? `「${query}」が入っている工事（${found}件）`
                    : `これから期限が来る${what}（${ongoing.length}件）`
                }
              />
            </IconLabel>
          </h2>
          {query && found > 0 && (
            <p className="text-sm">
              <Phrased
                text={`これから期限が来るもの${ongoing.length}件・まとめてまかせる契約${longTerm.length}件・期限が過ぎたもの${past.length}件です。`}
              />
            </p>
          )}
          {(query ? found : ongoing.length) === 0 && (
            <p className="rounded-2xl border border-mirai-panel bg-white p-4 leading-relaxed">
              <Phrased
                text={
                  query
                    ? "見つかりませんでした。言葉を短くするか、ほかの言い方で探してください。"
                    : `これから期限が来る${what}は、いまはありません。`
                }
              />
            </p>
          )}
          {years.length > 0 && (
            <FoldGroup>
              {years.map(({ year, works }, i) => (
                <details
                  key={year}
                  id={worksYearId(year)}
                  // 絞ったときは少ないので、全部開いておく
                  open={
                    i === 0 ||
                    kind !== undefined ||
                    ward !== undefined ||
                    query !== ""
                  }
                  className="rounded-2xl border border-mirai-panel bg-white"
                >
                  <summary className={FOLD_SUMMARY_GIST_CLASS}>
                    <h3 className="text-base font-bold">
                      <Phrased
                        text={
                          year === null
                            ? yearLabel(year)
                            : `${yearLabel(year)}が期限の工事`
                        }
                      />
                    </h3>
                    <span className="row-span-2">
                      <FoldMark />
                    </span>
                    <span className="text-sm text-mirai-text">
                      {`${works.length}件`}
                    </span>
                  </summary>
                  <div className="flex flex-col gap-2 px-3 pb-4">
                    <WorkRows
                      works={works.slice(0, firstOf(works))}
                      today={today}
                    />
                    {works.length > firstOf(works) && (
                      <RestFold
                        id={`${worksYearId(year)}-more`}
                        label={`残りの${works.length - firstOf(works)}件`}
                      >
                        <WorkRows
                          works={works.slice(firstOf(works))}
                          today={today}
                        />
                      </RestFold>
                    )}
                  </div>
                  {pastCountIn(year) > 0 && (
                    // 同じ年で、もう過ぎたものは下の別の欄にあるので、行き方を出す
                    <a
                      href={`#${worksYearId(year, true)}`}
                      className="mx-4 mb-3 flex min-h-11 items-center text-base font-bold text-primary-accent underline underline-offset-4"
                    >
                      <span>{`この年に期限が過ぎた${pastCountIn(year)}件を見る`}</span>
                    </a>
                  )}
                </details>
              ))}
            </FoldGroup>
          )}
          <JumpBackLink
            targetId={query ? SEARCH_ID : ward ? WARDS_ID : KINDS_ID}
          >
            {query ? "探し直す" : ward ? "区を選び直す" : "種類や区を選び直す"}
          </JumpBackLink>
        </section>

        {(longTerm.length > 0 || past.length > 0) && (
          <FoldGroup>
            {longTerm.length > 0 && (
              <details
                id="works-long"
                open={openRest}
                className="rounded-2xl border border-mirai-panel bg-white"
              >
                <summary className={FOLD_SUMMARY_GIST_CLASS}>
                  <h2 className="text-lg font-bold">
                    <IconLabel icon={Handshake}>
                      <Phrased text="まとめてまかせる契約" />
                    </IconLabel>
                  </h2>
                  <span className="row-span-2">
                    <FoldMark />
                  </span>
                  <span className="text-sm text-mirai-text">
                    <Phrased
                      text={`設計や工事、運営などをまとめて頼むもの${longTerm.length}件`}
                    />
                  </span>
                </summary>
                <div className="flex flex-col gap-3 px-3 pb-4">
                  <p className="px-1 text-sm leading-relaxed">
                    <Phrased text="民間の会社などに、設計から工事まで、多くはその後の運営や手入れまで、まとめて頼みます。期限は契約の終わりで、建物ができる日ではありません。" />
                  </p>
                  <WorkRows works={longTerm} today={today} heading="h3" />
                </div>
              </details>
            )}

            {past.length > 0 && (
              <details
                id="works-past"
                open={openRest}
                className="rounded-2xl border border-mirai-panel bg-white"
              >
                <summary className={FOLD_SUMMARY_GIST_CLASS}>
                  <h2 className="text-lg font-bold">
                    <IconLabel icon={History}>
                      <Phrased text={`期限が過ぎた${what}`} />
                    </IconLabel>
                  </h2>
                  <span className="row-span-2">
                    <FoldMark />
                  </span>
                  <span className="text-sm text-mirai-text">
                    <Phrased text={`令和元年からの契約${past.length}件`} />
                  </span>
                </summary>
                <div className="px-4 pb-2">
                  <p className="pb-3 text-sm">
                    <Phrased text="議案からは、工事が終わったかどうかは分かりません。" />
                  </p>
                  {pastYears.map(({ year, works }) => (
                    <details
                      key={year}
                      id={worksYearId(year, true)}
                      open={openRest}
                      className="border-t border-mirai-border"
                    >
                      <summary className={FOLD_SUMMARY_CLASS}>
                        <h3 className="py-2">
                          {yearLabel(year)}
                          <span className="ml-3 whitespace-nowrap">
                            {`${works.length}件`}
                          </span>
                        </h3>
                        <FoldMark />
                      </summary>
                      <WorkRows works={works} today={today} className="pb-4" />
                    </details>
                  ))}
                </div>
              </details>
            )}
          </FoldGroup>
        )}
      </div>
    </PageBody>
  );
}

/** 種類ごとの金額の棒。押すと、下の一覧をその種類だけにする */
function KindNav({
  totals,
  longTermCount,
  kind,
}: {
  totals: readonly KindTotal[];
  /** 棒に入れていない、まとめてまかせる契約の数 */
  longTermCount: number;
  kind?: WorkKind;
}) {
  const max = Math.max(1, ...totals.map((t) => t.yen));
  return (
    <nav
      aria-labelledby={KINDS_ID}
      className="wide:row-span-2 flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2
        id={KINDS_ID}
        tabIndex={-1}
        className="text-lg font-bold outline-hidden"
      >
        <Phrased text="何の工事に、いくらの契約か" />
      </h2>
      <p className="text-sm text-mirai-text">
        <Phrased
          text={`これから期限が来る工事の、契約の金額を足したものです。何年かかけて払うので、1年分の額ではありません。${
            longTermCount > 0
              ? `下の「まとめてまかせる契約」${longTermCount}件は、入れていません。`
              : ""
          }`}
        />
      </p>
      <p className="flex items-center gap-2 text-sm font-bold print:hidden">
        <Pointer className="size-5 shrink-0 text-primary-accent" aria-hidden />
        <span>
          <Phrased text="押すと、その種類の工事だけを見られます" />
        </span>
      </p>
      {kind && (
        <Link
          href={`${routes.works()}#${LIST_ID}` as Route}
          className="flex min-h-11 items-center self-start text-base font-bold text-primary-accent underline underline-offset-4"
        >
          <span>全部の種類を見る</span>
        </Link>
      )}
      <div role="list" className="flex flex-col gap-1.5">
        {totals.map((total) => {
          const Icon = KIND_ICONS[total.kind];
          const selected = total.kind === kind;
          return (
            <div role="listitem" key={total.kind}>
              <Link
                href={`${routes.works(total.kind)}#${LIST_ID}` as Route}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-sm ${
                  selected
                    ? "border-primary-accent bg-white ring-2 ring-primary-accent ring-inset forced-colors:border-4 forced-colors:border-[Highlight]"
                    : "border-mirai-press-border bg-mirai-press hover:bg-mirai-press-hover"
                }`}
              >
                <Icon
                  className="size-6 shrink-0 text-primary-accent"
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-bold">{total.label}</span>
                    <span className="ml-auto flex flex-wrap items-baseline justify-end gap-x-2">
                      <span>{`${total.count}件`}</span>
                      <span className="font-bold">{formatOku(total.yen)}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="block h-3 w-full">
                    <span
                      className="block h-full rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                      style={{
                        width: `${Math.max((total.yen / max) * 100, 1)}%`,
                      }}
                    />
                  </span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </nav>
  );
}

function WorkRows({
  works,
  today,
  heading: Heading = "h4",
  className = "",
}: {
  works: readonly Work[];
  today: string;
  heading?: "h3" | "h4";
  className?: string;
}) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div role="list" className={`${ROW_LIST_CLASS} ${className}`}>
      {works.map((work) => (
        <div
          role="listitem"
          key={work.billId}
          id={workAnchor(work.billId)}
          tabIndex={-1}
          // 議案のページから来たときに、どの行か分かるようにする
          className="@container rounded-xl outline-hidden focus:ring-4 focus:ring-primary-accent focus:ring-offset-2"
        >
          <WorkLink work={work} today={today} Heading={Heading} />
        </div>
      ))}
    </div>
  );
}

function WorkLink({
  work,
  today,
  Heading,
}: {
  work: Work;
  today: string;
  Heading: "h3" | "h4";
}) {
  const Icon = KIND_ICONS[work.kind];
  // 題に区の名前があれば、くり返さない
  const wards = getBillWards(work.billId).filter(
    (ward) => !work.title.includes(ward)
  );
  const firstYen = work.firstYen !== null && formatMan(work.firstYen);
  const place = findPlace(work.billId);
  const shape = place && SHAPES[place.shape].short;
  const isPast = work.until !== null && work.until < today;
  const remaining = work.until && describeRemaining(work.until, today);
  return (
    <Link
      href={routes.billDetail(work.billId)}
      className={`flex break-inside-avoid items-center gap-3 rounded-xl px-3 py-3 ${PRESS_CLASS}`}
    >
      {place ? (
        // 建物の名前は題にあるので、絵は読み上げない
        <Image
          src={smallPicture(place.id, isPast ? "past" : "ahead")}
          alt=""
          width={480}
          height={320}
          unoptimized
          className="aspect-square w-20 shrink-0 self-start rounded-lg object-cover max-[379px]:w-12 large-font:max-[499px]:w-12 big-text:w-12 @max-[13rem]:hidden"
        />
      ) : (
        <Icon
          className="size-7 shrink-0 self-start text-primary-accent @max-[13rem]:hidden"
          aria-hidden
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1 self-start">
        <Heading className="font-bold leading-snug">
          <Phrased text={work.title} />
        </Heading>
        {wards.length > 0 && (
          <span className="text-sm">{wards.join("・")}</span>
        )}
        <span className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-sm">
          <span className="whitespace-nowrap text-lg font-bold @max-[13rem]:whitespace-normal @max-[9rem]:text-base">
            {formatMan(work.yen)}
          </span>
          <span className="flex items-center gap-1">
            {work.until && <TimingMark timing={isPast ? "past" : "ahead"} />}
            <span>
              {work.until
                ? `${formatDateJa(work.until)}まで`
                : "期限の日付は未定"}
            </span>
          </span>
          {remaining && (
            <span className="whitespace-nowrap font-bold">{remaining}</span>
          )}
        </span>
        {(firstYen || work.firstUntil) && (
          // 金額と期限を「、」でつなぐと、狭い画面で「、」だけが次の行に落ちるので、離して並べる
          <span className="flex flex-wrap gap-x-3 text-sm">
            {firstYen && (
              <span>
                <Phrased text={`決めたときは${firstYen}`} />
              </span>
            )}
            {work.firstUntil && (
              <span>
                <Phrased
                  text={`${firstYen ? "そのときの期限は" : "決めたときの期限は"}${formatDateJa(work.firstUntil)}`}
                />
              </span>
            )}
          </span>
        )}
        {place && (
          <span className="flex items-center gap-1 text-sm">
            <Box className="size-4 shrink-0 text-primary-accent" aria-hidden />
            <span className="min-w-0 wrap-anywhere">
              {shape ? `立体で見られる（絵は、${shape}）` : "立体で見られる"}
            </span>
          </span>
        )}
      </span>
      <span className="shrink-0 @max-[9rem]:hidden">
        <RowArrow />
      </span>
    </Link>
  );
}
