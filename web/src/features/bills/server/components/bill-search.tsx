import { MapPin, Search } from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { NewestSessionLink } from "@/features/council-sessions/server/components/newest-session-link";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { firstItemCount } from "@/features/council-sessions/shared/utils/first-items";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { SearchedWordNote } from "@/features/words/server/components/council-words";
import { findCouncilWord } from "@/features/words/shared/utils/find-council-word";
import { Phrased } from "@/lib/phrase/phrased";
import { BILL_FILTERS_ANCHOR, routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { BillSearchForm } from "../../client/components/bill-search-form";
import { FilterFocus } from "../../client/components/filter-link";
import { KindChipNav } from "../../client/components/kind-chip-nav";
import { SearchInDetailButton } from "../../client/components/search-in-detail-button";
import { SearchPageNav } from "../../client/components/search-page-nav";
import { ThemeChipNav } from "../../client/components/theme-chip-nav";
import { WardChipNav } from "../../client/components/ward-chip-nav";
import { WardMap3d } from "../../client/components/ward-map-3d";
import { countFilters, filterHeading } from "../../shared/utils/bill-filters";
import { formatWardPlace } from "../../shared/utils/bill-wards";
import { findSearchKind } from "../../shared/utils/search-kinds";
import { eraYear } from "../../shared/utils/ward-years";
import { getKindChips } from "../loaders/get-bill-kinds";
import {
  getAllBillWards,
  getWardChips,
  getWards,
} from "../loaders/get-bill-wards";
import { getWardYears } from "../loaders/get-ward-years";
import type { readBillFilters } from "../loaders/read-bill-filters";
import {
  type BillSearchResult,
  countBills,
  countBillsInDetail,
  findBills,
  getBillFacets,
} from "../loaders/search-published-bills";
import { BillFilterPanel, COUNT_ID } from "./bill-filter-panel";
import { OtherPageHits } from "./other-page-hits";
import { SearchResultList } from "./search-result-list";
import { YearSearchNav } from "./year-bars-nav";

type Read = Awaited<ReturnType<typeof readBillFilters>>;

const TITLE_ID = "search-title";

/** 議案を探すページの中身。条件が無ければ入口、あれば「しぼる」のボタンと結果 */
export async function BillSearch({ read, page }: { read: Read; page: number }) {
  const { filters } = read;
  return (
    <>
      {countFilters(filters) === 0 ? (
        <SearchStart themes={read.themes} />
      ) : (
        <SearchResults read={read} page={page} />
      )}
      <FilterFocus
        href={routes.searchFiltered(filters)}
        level={await getDifficultyLevel()}
        targetIds={`${COUNT_ID} results ${TITLE_ID}`}
      />
    </>
  );
}

/** 年・テーマ・区・種類から探し始めるボタン（どれも畳んでおく） */
export async function SearchNavs({ themes }: Pick<Read, "themes">) {
  const [{ years }, kinds] = await Promise.all([
    getBillFacets({}),
    getKindChips(),
  ]);
  return (
    <div className="lined-folds flex flex-col divide-y divide-mirai-border border-y border-mirai-border">
      <ThemeChipNav chips={themes} />
      <YearSearchNav years={years} />
      <WardChipNav chips={getWardChips()} />
      <KindChipNav chips={kinds} />
    </div>
  );
}

const SEARCH_BOX_CLASS =
  "flex flex-col gap-5 rounded-2xl border border-mirai-panel bg-white p-4";

async function SearchStart({ themes }: Pick<Read, "themes">) {
  return (
    <div className="flex flex-col gap-6">
      <Title>議案を探す</Title>
      <div className={SEARCH_BOX_CLASS}>
        <WordSearch />
        <SearchNavs themes={themes} />
      </div>
      <WardMap3d chips={getWardChips()} years={await getWardYears()} />
    </div>
  );
}

async function SearchResults({ read, page }: { read: Read; page: number }) {
  const { filters, theme, kind, themes } = read;
  const { q, ward, year } = filters;
  const [result, facets] = await Promise.all([
    findBills(filters, page),
    getBillFacets(filters),
  ]);
  const heading = filterHeading(filters, read);
  const single = countFilters(filters) === 1;
  // 市会の言葉で探したら、その意味も見せる
  const councilWord = q ? findCouncilWord(q) : null;
  return (
    <div className="flex flex-col gap-4">
      {/* 条件を変えたときも「しぼる」の欄へ戻るときも、何の議案が何件かが見えるように、題の所へ移る */}
      <div
        id={BILL_FILTERS_ANCHOR}
        className="flex flex-wrap items-baseline justify-between gap-x-3"
      >
        <Title>{heading}</Title>
        {result.total > 0 && (
          // 条件を変えたあと、キーボードと読み上げの位置をここへ移す（FilterFocus）
          <p
            key={`count-${heading}-${result.total}`}
            id={COUNT_ID}
            tabIndex={-1}
            className="ml-auto text-lg font-bold whitespace-nowrap outline-hidden"
          >
            {`${result.total.toLocaleString()}件`}
          </p>
        )}
      </div>

      {councilWord && <SearchedWordNote word={councilWord} />}

      {/* 見つからなかったことを先に伝え、すぐ下の探す欄・「しぼる」の欄へつなげる */}
      {result.total === 0 && (
        <NotFound
          heading={heading}
          filters={filters}
          single={single}
          suggestions={result.suggestions}
        />
      )}

      {single && result.total === 0 ? (
        // 1 つの条件で 1 件も無いときは、次の探し方を出す（しぼる物が無い）
        <div className={SEARCH_BOX_CLASS}>
          <WordSearch filters={filters} />
          <SearchNavs themes={themes} />
        </div>
      ) : (
        <WordSearch filters={filters} compact />
      )}

      {(result.total > 1 || !single) && (
        <BillFilterPanel
          filters={filters}
          counts={facets.counts}
          years={facets.years}
          total={result.total}
          theme={theme}
          kind={kind}
          themes={themes}
          wards={getWards()}
        />
      )}

      {result.total > 0 && (
        <ResultList
          // 条件か件数が変わったら、中を作り直す（ふりがなが付いた文字は React が書き換えられない）
          key={`${heading}\n${year}\n${result.total}\n${result.bodyOnly?.total}`}
          read={read}
          result={result}
        />
      )}

      {/* 言葉が条例・施設・工事の一覧にもあれば、そこへ行けるようにする（結果を先に見せる） */}
      {q && single && (
        <Suspense key={`other-${q}`} fallback={null}>
          <OtherPageHits query={q} />
        </Suspense>
      )}
      {ward && countFilters({ ...filters, year: undefined }) === 1 && (
        <Link
          // 区が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
          key={`ward-${ward}`}
          href={routes.wards(ward)}
          className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
        >
          <MapPin className="size-5 shrink-0 text-primary-accent" aria-hidden />
          <span className="min-w-0 flex-1">
            <Phrased text={`${ward}の市の施設と工事も見る`} />
          </span>
          <RowArrow />
        </Link>
      )}
    </div>
  );
}

/** 大見出し。何の議案かを出す */
function Title({ children }: { children: string }) {
  return (
    <h1
      // 前の見出しに付けたふりがなが遅れて届き、新しい見出しを上書きしないように作り直す
      key={`title-${children}`}
      id={TITLE_ID}
      tabIndex={-1}
      className="text-[1.375rem] font-bold text-black leading-[1.48] outline-hidden"
    >
      {children}
    </h1>
  );
}

/** 言葉で探す欄。ほかの条件が付いているときは、その中から探す */
function WordSearch({
  filters = {},
  compact = false,
}: {
  filters?: Read["filters"];
  /** 結果の上に置くとき。ほかの条件が無ければ、見出しは目では出さない */
  compact?: boolean;
}) {
  const { q, ...keep } = filters;
  const heading =
    countFilters(keep) > 0 ? "この中から、言葉で探す" : "言葉で探す";
  return (
    <div className="flex flex-col gap-2">
      <h2
        key={heading}
        className={
          compact && countFilters(keep) === 0
            ? "sr-only"
            : "text-base font-bold"
        }
      >
        <IconLabel icon={Search}>{heading}</IconLabel>
      </h2>
      <BillSearchForm
        // 欄の文字は初めの 1 回しか入らないので、言葉が変わったら（札で外したときなど）作り直す
        key={q ?? ""}
        defaultValue={q ?? ""}
        keep={keep}
      />
    </div>
  );
}

async function NotFound({
  heading,
  filters,
  single,
  suggestions = [],
}: {
  heading: string;
  filters: Read["filters"];
  /** 条件が 1 つだけか */
  single: boolean;
  suggestions?: BillSearchResult["suggestions"];
}) {
  const { q, year } = filters;
  // ふつうの説明には無くても、「詳しく」の説明にはあるか
  const inDetail = await countBillsInDetail(filters).catch(() => 0);
  // 始まったばかりの年は、議案が無いのではなく、まだ載せていない
  const isThisYear = year === Number(todayInJapan().slice(0, 4));
  // 言葉のせいで 1 件も無いのか、組み合わせのせいか
  const wordOnly = q && !single ? await countBills({ q }) : 0;
  const hint =
    inDetail > 0
      ? "「詳しく」の説明から探すと、見つかります。"
      : !single
        ? "下の「しぼる」の、×の付いた青い札を押すと、条件を1つずつ外せます。"
        : single && isThisYear
          ? "説明ができたものから順に載せます。"
          : !q
            ? "下のテーマや年からも探せます。"
            : suggestions.length > 0
              ? "次の言葉なら見つかります。下のテーマや区からも探せます。"
              : "短い言葉や、ほかの言い方にすると、見つかることがあります。下のテーマや区からも探せます。";
  return (
    <>
      <div
        // 「詳しく」を切り替えると件数が変わるので、件数も入れる
        key={`empty-${heading}-${inDetail}-${suggestions.map((s) => s.word + s.count).join()}`}
        className="flex items-center gap-4 rounded-2xl border border-mirai-panel bg-white p-4"
      >
        <Image
          src="/images/readingbook_woman_green.png"
          alt=""
          width={96}
          height={96}
          className="hidden h-24 w-auto shrink-0 min-[360px]:block big-text:hidden dark:rounded-2xl dark:bg-white"
        />
        <div className="flex min-w-0 flex-col gap-2 text-base [overflow-wrap:anywhere]">
          <p className="font-bold">
            <Phrased
              text={
                !single
                  ? inDetail > 0
                    ? "ふつうの説明では、この条件に全部合う議案は、見つかりませんでした。"
                    : "この条件に全部合う議案は、ありません。"
                  : isThisYear
                    ? `${eraYear(year)}（${year}年）の議案は、まだ載せていません。`
                    : q
                      ? inDetail > 0
                        ? `ふつうの説明では、「${q}」は見つかりませんでした。`
                        : `「${q}」が入った議案は、見つかりませんでした。`
                      : "この条件に合う議案は、ありません。"
              }
            />
          </p>
          <p className="text-sm text-mirai-text">
            <Phrased text={hint} />
          </p>
          {inDetail > 0 && <SearchInDetailButton count={inDetail} />}
          {(suggestions.length > 0 || (q && wordOnly > 0)) && (
            <div role="list" className="flex flex-wrap gap-2">
              {(suggestions.length > 0
                ? suggestions
                : [{ word: q ?? "", count: wordOnly }]
              ).map(({ word, count }) => (
                <div role="listitem" key={word}>
                  <Link
                    href={routes.searchByWord(word)}
                    rel={crawlRel(routes.searchByWord(word))}
                    className={`flex min-h-11 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${PRESS_CLASS}`}
                  >
                    <span>
                      {single ? `「${word}」で探す` : `「${word}」だけで探す`}
                    </span>
                    <span className="font-medium">{count}件</span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {single && <NewestSessionLink />}
    </>
  );
}

async function ResultList({
  read: { filters, kind },
  result,
}: {
  read: Read;
  result: BillSearchResult;
}) {
  const { ward } = filters;
  const { range } = result;
  const billWards = getAllBillWards();
  const sessionNameById = new Map(
    (await getAllCouncilSessions()).map((s) => [s.id, withWesternYear(s.name)])
  );
  // 本文にだけ出てくる議案は、題や短い説明で見つかった議案と分けて数える
  const bodyTotal = result.bodyOnly?.total ?? 0;
  const titleTotal = result.total - bodyTotal;
  // 1 ページ目は初めの分だけ見せる（続きを見ている人には、全部見せる）
  const firstCount = firstItemCount(result.bills.length, range.page > 1);
  const kindNote =
    kind?.note ??
    (filters.result === "split" ? findSearchKind("split")?.note : undefined);
  return (
    <div className="flex flex-col gap-4">
      {/* 「続きを見る」を押すと、画面とキーボードの位置をここへ移す（SearchPageNav） */}
      <p
        id="results"
        tabIndex={-1}
        // 数は大見出しの横にあるので、目では出さない
        className="sr-only"
      >
        {`${result.total.toLocaleString()}件あります`}
      </p>
      {titleTotal > 0 && bodyTotal > 0 && (
        <p className="text-sm text-mirai-text">
          {`このうち${bodyTotal.toLocaleString()}件は、説明の本文にだけ出てくる議案です（後ろに並べています）。`}
        </p>
      )}
      {result.note && (
        // 「詳しく」を切り替えると文が変わることがある（ふりがなが付いた文字は React が書き換えられない）
        <p key={result.note} className="text-sm text-mirai-text">
          {result.note}
        </p>
      )}
      {ward && (
        <p className="text-sm text-mirai-text">
          <Phrased
            text={`要約に${ward}の施設や工事などが書かれた議案です。市の全体にかかる議案は入っていません。`}
          />
        </p>
      )}
      {kindNote && (
        <p className="text-sm text-mirai-text">
          <Phrased text={kindNote} />
        </p>
      )}
      {range.lastPage > 1 && (
        // ページが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）。
        // 下の一覧と key が重なると、前のページの文が消えずに残る
        <p key={`range-${range.page}`} className="text-sm text-mirai-text">
          <Phrased
            text={`${bodyTotal ? "題や短い説明に出てくる議案を先に、それぞれ新しい順に" : "新しい順に"}${
              // 1 ページ目は続きを畳んでいるので、何件目までかは書かない
              range.page === 1
                ? "並べています。"
                : `、${range.from.toLocaleString()}〜${range.to.toLocaleString()}件目を出しています（全${range.lastPage}ページの${range.page}ページ目）。`
            }`}
          />
        </p>
      )}
      <SearchResultList
        // ページごとに作り直し、続きの開閉を持ち越さない
        key={`list-${range.page}`}
        bills={result.bills}
        firstCount={firstCount}
        moreLabel={`続きを見る（${(firstCount + 1).toLocaleString()}〜${range.to.toLocaleString()}件目）`}
        bodyOnly={result.bodyOnly}
        sessionNameById={sessionNameById}
        placeOf={(bill) =>
          ward ? formatWardPlace(billWards[bill.id] ?? [ward], ward) : undefined
        }
        after={
          <SearchPageNav
            total={result.total}
            range={range}
            // 1 ページ目へ戻るときは、ボタンの「1〜20件目」のとおり全部出す
            prevHref={routes.searchPage(
              filters,
              range.page - 1,
              range.page === 2
            )}
            nextHref={routes.searchPage(filters, range.page + 1)}
            resultsId="results"
          />
        }
      />
      {result.bills.length > 8 && (
        <JumpBackLink targetId={BILL_FILTERS_ANCHOR}>
          件数と「しぼる」の欄へ戻る
        </JumpBackLink>
      )}
    </div>
  );
}
