import { ArrowRight, Landmark, MapPin, Search } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { Container } from "@/components/layouts/container";
import { PRESS_CLASS } from "@/components/press-style";
import { siteConfig } from "@/config/site.config";
import { BillSearchForm } from "@/features/bills/client/components/bill-search-form";
import { KindChipNav } from "@/features/bills/client/components/kind-chip-nav";
import { SearchPageNav } from "@/features/bills/client/components/search-page-nav";
import { ThemeChipNav } from "@/features/bills/client/components/theme-chip-nav";
import { WardChipNav } from "@/features/bills/client/components/ward-chip-nav";
import { WardMap3d } from "@/features/bills/client/components/ward-map-3d";
import { OtherPageHits } from "@/features/bills/server/components/other-page-hits";
import { ResultThemesNav } from "@/features/bills/server/components/result-themes-nav";
import { SearchResultList } from "@/features/bills/server/components/search-result-list";
import { YearBarsNav } from "@/features/bills/server/components/year-bars-nav";
import { getKindChips } from "@/features/bills/server/loaders/get-bill-kinds";
import {
  getAllBillWards,
  getWardChips,
  getWards,
} from "@/features/bills/server/loaders/get-bill-wards";
import { getThemeChips } from "@/features/bills/server/loaders/get-theme-chips";
import {
  getKindThemes,
  getWardThemes,
  getWardThemeYears,
} from "@/features/bills/server/loaders/get-ward-themes";
import { getWardYears } from "@/features/bills/server/loaders/get-ward-years";
import {
  getKindYears,
  getSearchYears,
  getThemeYears,
  listPublishedBillsByKind,
  listPublishedBillsByTag,
  listPublishedBillsByWard,
  searchPublishedBills,
} from "@/features/bills/server/loaders/search-published-bills";
import {
  findWard,
  formatWardPlace,
} from "@/features/bills/shared/utils/bill-wards";
import { findSearchKind } from "@/features/bills/shared/utils/search-kinds";
import {
  parseSearchPage,
  SEARCH_PAGE_SIZE,
} from "@/features/bills/shared/utils/search-page";
import { normalizeSearchQuery } from "@/features/bills/shared/utils/search-query";
import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { findYear } from "@/features/bills/shared/utils/year-counts";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { getNewestSessionWithBills } from "@/features/council-sessions/server/loaders/get-newest-session-with-bills";
import { firstItemCount } from "@/features/council-sessions/shared/utils/first-items";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { SearchedWordNote } from "@/features/words/server/components/council-words";
import { findCouncilWord } from "@/features/words/shared/utils/find-council-word";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo/page-metadata";

type Props = {
  searchParams: Promise<{
    q?: string | string[];
    tag?: string | string[];
    ward?: string | string[];
    kind?: string | string[];
    /** 区や種類の議案を、さらにテーマで絞る */
    theme?: string | string[];
    year?: string | string[];
    page?: string | string[];
  }>;
};

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const kindHeading = (kind: { heading: string }, theme?: { label: string }) =>
  theme
    ? `テーマ「${splitThemeLabel(theme.label).text}」の${kind.heading}`
    : kind.heading;

/**
 * 言葉（q）があれば言葉で、無ければテーマ（tag）、区（ward）、種類（kind）の順に見て探す。
 * テーマ・区・種類はボタンに出ているものだけを受け付ける（知らないものは DB に問い合わせない）。
 */
async function readParams(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const q = normalizeSearchQuery(first(params.q));
  const chips = await getThemeChips();
  const tagId = first(params.tag);
  const theme = q ? undefined : chips.find((c) => c.id === tagId);
  const ward =
    q || theme ? undefined : findWard(getWards(), first(params.ward));
  const kind =
    q || theme || ward ? undefined : findSearchKind(first(params.kind));
  const themesIn = (year?: number) =>
    ward
      ? getWardThemes(ward, year)
      : kind
        ? getKindThemes(kind.kind, year)
        : [];
  // 区や種類の議案を、さらに絞っているテーマ
  const subTheme = (await themesIn()).find((t) => t.id === first(params.theme));
  const allYears = q
    ? await getSearchYears(q)
    : theme
      ? await getThemeYears(theme.id)
      : ward
        ? (await getWardYears())
            .map((y) => ({ year: y.year, count: y.counts[ward] }))
            .reverse()
        : kind
          ? await getKindYears(kind.kind, subTheme?.id)
          : [];
  // 区の議案をテーマで絞っているあいだは、年の棒もそのテーマの数にする
  const years =
    ward && subTheme
      ? await getWardThemeYears(ward, subTheme.id, allYears)
      : allYears;
  const year = findYear(years, first(params.year));
  const page = parseSearchPage(first(params.page));
  const subThemes = await themesIn(year);
  return {
    q,
    theme,
    ward,
    subThemes,
    subTheme,
    kind,
    year,
    years,
    chips,
    page,
  };
}

function findBills({
  q,
  theme,
  ward,
  subTheme,
  kind,
  year,
  page,
}: Awaited<ReturnType<typeof readParams>>) {
  if (q) return searchPublishedBills(q, page, year);
  if (theme) return listPublishedBillsByTag(theme.id, page, year);
  if (ward) return listPublishedBillsByWard(ward, page, year, subTheme?.id);
  if (kind)
    return listPublishedBillsByKind(kind.kind, page, year, subTheme?.id);
  return null;
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const read = await readParams(searchParams);
  const { q, theme, ward, subTheme, kind, year } = read;
  // 2 ページ目からは、題でも何ページ目かが分かるようにする
  const shownPage = read.page > 1 ? (await findBills(read))?.range.page : 1;
  const pageNote = shownPage && shownPage > 1 ? `（${shownPage}ページ目）` : "";
  const pageQuery = shownPage && shownPage > 1 ? `&page=${shownPage}` : "";
  if (q) {
    return {
      ...pageMetadata({
        title: `「${q}」の議案${year ? `（${eraYear(year)}）` : ""}${pageNote}`,
        description: `${siteConfig.councilName}に出された議案を「${q}」で探した結果です。`,
        path: `${routes.search()}?q=${encodeURIComponent(q)}${year ? `&year=${year}` : ""}${pageQuery}`,
      }),
      // 検索結果のページは検索エンジンに載せない
      robots: { index: false },
    };
  }
  if (theme) {
    const label = splitThemeLabel(theme.label).text;
    return pageMetadata({
      title: `テーマ「${label}」の議案${year ? `（${eraYear(year)}）` : ""}${pageNote}`,
      description: `${siteConfig.councilName}に${year ? `${withWesternYear(eraYear(year))}に` : ""}出された議案のうち、「${label}」に関わるものの一覧です。やさしい言葉の説明つき。`,
      path: `${routes.searchByTag(theme.id, year)}${pageQuery}`,
    });
  }
  if (ward) {
    return pageMetadata({
      title: `${ward}の${subTheme ? `テーマ「${splitThemeLabel(subTheme.label).text}」の` : ""}議案${year ? `（${eraYear(year)}）` : ""}${pageNote}`,
      description: `${siteConfig.councilName}に${year ? `${withWesternYear(eraYear(year))}に` : ""}出された議案のうち、${siteConfig.cityName}${ward}に関わるものの一覧です。やさしい言葉の説明つき。`,
      path: `${routes.searchByWard(ward, year)}${subTheme ? `&theme=${subTheme.id}` : ""}${pageQuery}`,
    });
  }
  if (kind) {
    return pageMetadata({
      title: `${kindHeading(kind, subTheme)}${year ? `（${eraYear(year)}）` : ""}${pageNote}`,
      description: `${siteConfig.councilName}の「${kind.heading}」の一覧です。${kind.note}`,
      path: `${routes.searchByKind(kind.kind)}${year ? `&year=${year}` : ""}${subTheme ? `&theme=${subTheme.id}` : ""}${pageQuery}`,
    });
  }
  return pageMetadata({
    title: "議案を探す",
    description: `${siteConfig.councilName}に出された議案を、言葉・テーマ・区・種類で探せます。`,
    path: routes.search(),
  });
}

export default async function SearchPage({ searchParams }: Props) {
  const read = await readParams(searchParams);
  const { q, theme, ward, subThemes, subTheme, kind, year, years, chips } =
    read;
  const [result, sessions, kindChips] = await Promise.all([
    findBills(read),
    getAllCouncilSessions(),
    getKindChips(),
  ]);
  // 言葉で探して 1 ページに収まるときは、絞るまでもないので棒を出さない
  const showYears =
    !q ||
    year !== undefined ||
    years.reduce((sum, y) => sum + y.count, 0) > SEARCH_PAGE_SIZE;
  // 本文にだけ出てくる議案は、題や短い説明で見つかった議案と分けて数える
  const bodyTotal = result?.bodyOnly?.total ?? 0;
  const titleTotal = (result?.total ?? 0) - bodyTotal;
  // 1 ページ目は初めの分だけ見せる（続きを見ている人には、全部見せる）
  const firstCount = firstItemCount(
    result?.bills.length ?? 0,
    (result?.range.page ?? 1) > 1
  );
  // 1 件も無いときの、次の行き先（読めなければ出さない）
  const newest =
    result?.total === 0
      ? await getNewestSessionWithBills().catch(() => null)
      : null;
  // 使うのは、何も選んでいないときの地図だけ
  const wardYears = result ? [] : await getWardYears();
  // 区や種類の議案をテーマで絞っているあいだは、次のページでも絞ったままにする
  const withTheme = (href: string, themeId = subTheme?.id) =>
    themeId ? href.replace("#", `&theme=${themeId}#`) : href;
  const hrefOf = (page: number, all = false) =>
    q
      ? routes.searchPage("q", q, page, year, all)
      : theme
        ? routes.searchPage("tag", theme.id, page, year, all)
        : kind
          ? withTheme(routes.searchPage("kind", kind.kind, page, year, all))
          : withTheme(routes.searchPage("ward", ward ?? "", page, year, all));
  const billWards = getAllBillWards();
  const sessionNameById = new Map(
    sessions.map((s) => [s.id, withWesternYear(s.name)])
  );
  // 市会の言葉で探したら、その意味も見せる
  const councilWord = q ? findCouncilWord(q) : null;
  const heading = q
    ? `「${q}」の議案${year ? `（${eraYear(year)}）` : ""}`
    : theme
      ? `テーマ「${splitThemeLabel(theme.label).text}」の議案${year ? `（${eraYear(year)}）` : ""}`
      : ward
        ? `${ward}の${subTheme ? `テーマ「${splitThemeLabel(subTheme.label).text}」の` : ""}議案${year ? `（${eraYear(year)}）` : ""}`
        : kind
          ? `${kindHeading(kind, subTheme)}${year ? `（${eraYear(year)}）` : ""}`
          : "";

  return (
    // 上は固定ヘッダーの高さぶん空ける（スマホは 2 行）
    <Container className="pt-40 pb-8 md:pt-12">
      <div className="flex flex-col gap-6">
        {/* 結果を出しているときは、何の議案かを大見出しにする */}
        <h1
          // 前の見出しに付けたふりがなが遅れて届き、新しい見出しを上書きしないように作り直す
          // （0 件の文と並ぶので、key が重ならないように前に印を付ける）
          key={`title-${heading}`}
          className="text-[1.375rem] font-bold text-black leading-[1.48]"
        >
          {heading || "議案を探す"}
        </h1>

        {ward && !subTheme && (
          <Link
            // 区が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
            key={`ward-${ward}`}
            href={routes.wards(ward)}
            className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
          >
            <MapPin
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <Phrased text={`${ward}の市の施設と工事も見る`} />
            </span>
            <ArrowRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        )}

        {councilWord && <SearchedWordNote word={councilWord} />}

        {/* 見つからなかったことを先に伝え、すぐ下の探す欄・テーマへつなげる */}
        {result && result.total === 0 && (
          <div
            // 「詳しく」を切り替えると件数が変わるので、件数も入れる
            key={`empty-${heading}-${result.suggestions?.map((s) => s.word + s.count).join()}`}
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
                    q
                      ? `「${q}」が入った議案は、見つかりませんでした。`
                      : ward
                        ? `${year ? `${eraYear(year)}の` : ""}${ward}の議案は、ありません。`
                        : "このテーマの議案は、まだありません。"
                  }
                />
              </p>
              {q && (
                <p className="text-sm text-mirai-text">
                  <Phrased
                    text={
                      result.suggestions?.length
                        ? "次の言葉なら見つかります。下のテーマや区からも探せます。"
                        : "短い言葉や、ほかの言い方にすると、見つかることがあります。下のテーマや区からも探せます。"
                    }
                  />
                </p>
              )}
              {result.suggestions && result.suggestions.length > 0 && (
                <div role="list" className="flex flex-wrap gap-2">
                  {result.suggestions.map(({ word, count }) => (
                    <div role="listitem" key={word}>
                      <Link
                        href={routes.searchByWord(word)}
                        className={`flex min-h-11 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${PRESS_CLASS}`}
                      >
                        <span>「{word}」で探す</span>
                        <span className="font-medium">{count}件</span>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {newest && (
          <Link
            href={routes.sessionBills(newest.slug)}
            className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
          >
            <Landmark
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <Phrased
                text={`いちばん新しい${withWesternYear(newest.session.name)}の議案を見る（${newest.count}件）`}
              />
            </span>
            <ArrowRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        )}

        <div
          id="search-box"
          tabIndex={-1}
          className="flex flex-col gap-5 rounded-2xl border border-mirai-panel bg-white p-4 outline-hidden"
        >
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-bold">
              <IconLabel icon={Search}>言葉で探す</IconLabel>
            </h2>
            <BillSearchForm defaultValue={q ?? ""} />
          </div>
          <ThemeChipNav
            chips={chips}
            activeTagId={theme?.id}
            // 結果を出しているときは畳み、結果を先に見せる（0 件なら、次の探し方として開いておく）
            collapsed={Boolean(result && result.total > 0)}
            heading={theme ? "ほかのテーマで探す" : "テーマで探す"}
          />
          <WardChipNav
            chips={getWardChips()}
            activeWard={ward}
            heading={ward ? "ほかの区で探す" : "住んでいる区で探す"}
          />
          <KindChipNav
            chips={kindChips}
            activeKind={kind?.kind}
            heading={kind ? "ほかの種類で探す" : "種類で探す"}
          />
        </div>

        {/* 言葉が条例・施設・工事の一覧にもあれば、そこへ行けるようにする */}
        {q && !year && (
          <Suspense key={`other-${q}`} fallback={null}>
            <OtherPageHits query={q} />
          </Suspense>
        )}

        {/* 何も選んでいないときだけ（結果を出しているときは結果を先に見せる） */}
        {!result && <WardMap3d chips={getWardChips()} years={wardYears} />}

        {showYears && (
          <YearBarsNav
            years={years}
            current={year}
            resultsId="results"
            countNote={kind?.since?.note}
            hrefOf={(y) =>
              q
                ? routes.searchByYear("q", q, y)
                : theme
                  ? routes.searchByYear("tag", theme.id, y)
                  : kind
                    ? withTheme(routes.searchByYear("kind", kind.kind, y))
                    : withTheme(routes.searchByYear("ward", ward ?? "", y))
            }
          />
        )}

        {(ward || kind) && result && result.total > 0 && (
          <ResultThemesNav
            heading={
              ward
                ? "この区の議案のテーマ"
                : kind?.kind === "petition"
                  ? "請願のテーマと結果"
                  : "この種類の議案のテーマ"
            }
            themes={subThemes}
            activeId={subTheme?.id}
            hrefOf={(id) =>
              withTheme(
                kind
                  ? routes.searchPage("kind", kind.kind, 1, year)
                  : routes.searchPage("ward", ward ?? "", 1, year),
                id ?? ""
              )
            }
          />
        )}

        {result && result.total > 0 && (
          <div
            // 探すものか件数が変わったら、中を作り直す（ふりがなが付いた文字は React が書き換えられない）
            key={[
              q,
              theme?.id,
              ward,
              subTheme?.id,
              kind?.kind,
              year,
              result.total,
              bodyTotal,
            ].join("\n")}
            className="flex flex-col gap-4"
          >
            {/* 「続きを見る」を押すと、画面とキーボードの位置をここへ移す（SearchPageNav） */}
            <p
              id="results"
              tabIndex={-1}
              className="text-lg font-bold outline-hidden"
            >
              {/* 何の議案かは大見出しにあるので、ここは数だけ */}
              {`${(titleTotal || result.total).toLocaleString()}件あります`}
            </p>
            {titleTotal > 0 && bodyTotal > 0 && (
              <p className="text-sm text-mirai-text">
                {`ほかに、説明の本文にだけ出てくる議案が${bodyTotal.toLocaleString()}件あります（後ろに並べています）。`}
              </p>
            )}
            {result.note && (
              // 「詳しく」を切り替えると文が変わることがある（ふりがなが付いた文字は React が書き換えられない）
              <p key={result.note} className="text-sm text-mirai-text">
                {result.note}
              </p>
            )}
            {theme && (
              <p className="text-sm text-mirai-text">
                要約ができた議案だけを、新しい定例会から出しています。
              </p>
            )}
            {ward && (
              <p className="text-sm text-mirai-text">
                <Phrased
                  text={`要約に${ward}の施設や工事などが書かれた議案です。市の全体にかかる議案は入っていません。`}
                />
              </p>
            )}
            {kind && (
              <p className="text-sm text-mirai-text">
                <Phrased text={kind.note} />
              </p>
            )}
            {result.range.lastPage > 1 && (
              // ページが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）。
              // 下の一覧と key が重なると、前のページの文が消えずに残る
              <p
                key={`range-${result.range.page}`}
                className="text-sm text-mirai-text"
              >
                <Phrased
                  text={`${result.bodyOnly?.total ? "題や短い説明に出てくる議案を先に、それぞれ新しい順に" : "新しい順に"}${
                    // 1 ページ目は続きを畳んでいるので、何件目までかは書かない
                    result.range.page === 1
                      ? "並べています。"
                      : `、${result.range.from.toLocaleString()}〜${result.range.to.toLocaleString()}件目を出しています（全${result.range.lastPage}ページの${result.range.page}ページ目）。`
                  }${q ? "言葉を足すと絞れます（例：保育 料金）。" : ""}`}
                />
              </p>
            )}
            <SearchResultList
              // ページごとに作り直し、続きの開閉を持ち越さない
              key={`list-${result.range.page}`}
              bills={result.bills}
              firstCount={firstCount}
              moreLabel={`続きを見る（${(firstCount + 1).toLocaleString()}〜${result.range.to.toLocaleString()}件目）`}
              bodyOnly={result.bodyOnly}
              sessionNameById={sessionNameById}
              placeOf={(bill) =>
                ward
                  ? formatWardPlace(billWards[bill.id] ?? [ward], ward)
                  : undefined
              }
              after={
                <SearchPageNav
                  total={result.total}
                  range={result.range}
                  // 1 ページ目へ戻るときは、ボタンの「1〜20件目」のとおり全部出す
                  prevHref={hrefOf(
                    result.range.page - 1,
                    result.range.page === 2
                  )}
                  nextHref={hrefOf(result.range.page + 1)}
                  resultsId="results"
                />
              }
            />
            {result.bills.length > 8 && (
              <JumpBackLink targetId="search-box">探す欄へ戻る</JumpBackLink>
            )}
          </div>
        )}
      </div>
    </Container>
  );
}
