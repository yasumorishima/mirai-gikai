import { ArrowRight, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { FoldCard } from "@/components/fold-card";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PRESS_CLASS } from "@/components/press-style";
import { TextLink } from "@/components/text-link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { PageShareButton } from "@/features/bills/client/components/share/page-share-button";
import { ThemeCountNav } from "@/features/bills/server/components/theme-count-nav";
import { getThemeTags } from "@/features/bills/server/loaders/get-bill-facts";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import { SEARCH_QUERY_MAX_LENGTH } from "@/features/bills/shared/utils/search-query";
import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { countThemes } from "@/features/council-sessions/shared/utils/theme-counts";
import { env } from "@/lib/env";
import { Phrased } from "@/lib/phrase/phrased";
import { ORDINANCES_LIST_ANCHOR, routes } from "@/lib/routes";
import {
  groupOrdinancesByYear,
  type Ordinance,
  searchOrdinances,
  shortOrdinanceName,
  yearOf,
} from "../../shared/utils/ordinance-view";
import { getOrdinances } from "../loaders/get-ordinances";
import { YearStrip } from "./year-strip";

const SEARCH_ID = "ordinances-search";

/** 「条例」のページの中身。市会で議案になった条例を、いちばん新しい議案の年ごとに並べる */
export async function OrdinanceList({
  tag,
  query,
}: {
  /** 絞っているテーマの id（知らない id なら絞らない） */
  tag?: string;
  /** 打った言葉（そろえたもの）。無しは空 */
  query: string;
}) {
  const [all, tags, level] = await Promise.all([
    getOrdinances(),
    getThemeTags(),
    getDifficultyLevel(),
  ]);
  const theme = query ? undefined : tags.find((t) => t.id === tag);
  const titles = query
    ? await getBillHeadlines([
        ...new Set(all.flatMap((o) => o.bills.map((b) => b.id))),
      ])
    : null;
  const shown = titles
    ? searchOrdinances(all, query, (id) => titles.get(id)?.title)
    : theme
      ? all.filter((o) => o.tags.some((t) => t.id === theme.id))
      : all;
  const years = yearsOf(all);
  const what = query
    ? `「${query}」が入っている条例`
    : theme
      ? `「${splitThemeLabel(theme.label).text}」の条例`
      : "すべての条例";
  return (
    // 絞り方や説明の詳しさが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <div key={`${theme?.id}:${query}:${level}`} className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">
          <Phrased text="条例（市のきまり）" />
        </h1>
        <p className="leading-relaxed">
          <Phrased text="条例は、市会で決める市のきまりです。条例を選ぶと、いつ、何が変わったかを年の順に見られます。" />
        </p>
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
          <IconLabel icon={Search}>条例を探す</IconLabel>
        </h2>
        <SearchForm query={query} />
      </section>

      <ThemeCountNav
        id="ordinances-themes"
        counts={countThemes(all, tags)}
        activeTagId={theme?.id}
        hrefOf={routes.ordinancesByTag}
      />

      <section
        aria-labelledby={ORDINANCES_LIST_ANCHOR}
        className="flex flex-col gap-3"
      >
        <h2
          id={ORDINANCES_LIST_ANCHOR}
          tabIndex={-1}
          className="text-lg font-bold outline-hidden"
        >
          <Phrased text={`${what}（${shown.length}件）`} />
        </h2>
        {(query || theme) && (
          <TextLink href={`${routes.ordinances()}#${ORDINANCES_LIST_ANCHOR}`}>
            すべての条例に戻す
          </TextLink>
        )}
        {shown.length === 0 ? (
          <p className="rounded-2xl border border-mirai-panel bg-white p-4 leading-relaxed">
            <Phrased text="見つかりませんでした。言葉を短くするか、ほかの言い方で探してください。令和元年からあとの議案の名前に出てこない条例は、載せていません。" />
          </p>
        ) : (
          <p className="text-sm">
            <Phrased
              text={`小さな棒は、その年に出された議案の数です（下の数字は西暦の終わり2けた。${years[0]}年から${years[years.length - 1]}年まで）。`}
            />
          </p>
        )}
        {groupOrdinancesByYear(shown).map(({ year, ordinances }, i) => (
          <FoldCard
            key={year}
            id={`ordinances-${year}`}
            level={3}
            heading={`${withWesternYear(eraYear(year))}に議案になった条例`}
            gist={`${ordinances.length}件${i > 0 ? "（より新しい年にも議案がある条例は、上の年に入れています）" : ""}`}
            // 探したときは少ないので、全部開いておく
            open={i === 0 || query !== ""}
          >
            <div role="list" className="flex flex-col gap-2">
              {ordinances.map((ordinance) => (
                <Row key={ordinance.name} ordinance={ordinance} years={years} />
              ))}
            </div>
          </FoldCard>
        ))}
        <JumpBackLink targetId={SEARCH_ID}>探し直す</JumpBackLink>
      </section>

      <FoldCard
        id="ordinances-notes"
        heading="この一覧の作り方"
        gist="載せている条例と、いない条例"
      >
        <ul className="flex list-disc flex-col gap-1 pr-1 pl-6 text-sm leading-relaxed">
          <li>
            令和元年の第2回定例会からあとに、つくる・変える・なくす議案が市会に出された条例です。いまある条例のすべてではありません。
          </li>
          <li>
            「○○条例等の一部改正」のように、いくつかの条例をまとめて変える議案は、名前の出ている条例にだけ入れています。そのため、変わっていても、ここに出ない条例や議案があります。
          </li>
          <li>否決された議案や、撤回された議案も数えています。</li>
        </ul>
      </FoldCard>

      <PageShareButton
        shareMessage={`条例がいつ変わったかの一覧｜${siteConfig.siteName}`}
        shareUrl={new URL(
          theme ? routes.ordinancesByTag(theme.id) : routes.ordinances(),
          env.webUrl
        ).toString()}
      />
    </div>
  );
}

/** 最初の議案の年から、いちばん新しい議案の年まで（間の年も入れる） */
export function yearsOf(ordinances: readonly Ordinance[]): number[] {
  const years = ordinances.flatMap((o) => o.bills.map(yearOf));
  if (years.length === 0) return [];
  const first = Math.min(...years);
  return Array.from(
    { length: Math.max(...years) - first + 1 },
    (_, i) => first + i
  );
}

function Row({
  ordinance,
  years,
}: {
  ordinance: Ordinance;
  years: readonly number[];
}) {
  const counts = new Map<number, number>();
  for (const bill of ordinance.bills) {
    counts.set(yearOf(bill), (counts.get(yearOf(bill)) ?? 0) + 1);
  }
  return (
    <div role="listitem" className="break-inside-avoid">
      <Link
        href={routes.ordinance(ordinance.name)}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="font-bold leading-snug">
            <Phrased text={shortOrdinanceName(ordinance.name)} />
          </span>
          <span className="text-sm">
            <Phrased
              text={`議案${ordinance.bills.length}件・新しいのは${ordinance.bills[0].sessionName}`}
            />
          </span>
          <YearStrip years={years} counts={counts} />
        </span>
        <ArrowRight
          className="size-5 shrink-0 text-primary-accent"
          aria-hidden
        />
      </Link>
    </div>
  );
}

function SearchForm({ query }: { query: string }) {
  return (
    <Form
      action={routes.ordinances()}
      role="search"
      className="flex flex-col gap-2"
    >
      <label htmlFor="ordinance-q" className="text-sm">
        <Phrased text="条例の名前や、変わったこと（例：公園、保育、手数料）" />
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="ordinance-q"
          type="search"
          name="q"
          required
          pattern=".*\S.*"
          title="探したい言葉を入れてください"
          defaultValue={query}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          // 16px 未満だと iPhone が入力時に拡大する
          className="h-12 min-w-0 flex-1 basis-40 rounded-full border border-input bg-white px-5 text-base outline-hidden focus:border-black focus-visible:ring-[3px] focus-visible:ring-mirai-focus"
        />
        <Button type="submit" className="h-12 px-6 text-base">
          探す
        </Button>
      </div>
    </Form>
  );
}
