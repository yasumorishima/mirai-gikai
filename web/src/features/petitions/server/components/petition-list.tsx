import {
  ArrowRight,
  ChartBarBig,
  Hand,
  HandHelping,
  type LucideIcon,
  MessagesSquare,
  Pointer,
} from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { RestFold } from "@/components/rest-fold";
import { ROW_LIST_CLASS } from "@/components/row-list";
import { TextLink } from "@/components/text-link";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillLinkRow } from "@/features/bills/server/components/bill-link-row";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { ThemeCountNav } from "@/features/bills/server/components/theme-count-nav";
import { YearBar } from "@/features/bills/server/components/year-bars";
import { getThemeTags } from "@/features/bills/server/loaders/get-bill-facts";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import { getBillVotes } from "@/features/bills/server/loaders/get-bill-votes";
import { oppositionNote } from "@/features/bills/shared/utils/bill-vote-summary";
import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import {
  countYears,
  type YearCount,
} from "@/features/bills/shared/utils/year-counts";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { countThemes } from "@/features/council-sessions/shared/utils/theme-counts";
import { Phrased } from "@/lib/phrase/phrased";
import { PETITIONS_LIST_ANCHOR, routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import {
  countResults,
  groupPetitionsByYear,
  PETITION_RESULT_NOTES,
  type Petition,
  petitionYear,
} from "../../shared/utils/petition-view";
import { getPetitions } from "../loaders/get-petitions";

const RESULTS_ID = "petitions-results";
/** 1 つの年で、初めから見せる請願の数 */
const FIRST = 8;
/** 「残りの◯件」を開くたびに見せる数 */
const STEP = 20;

const STEPS: readonly { icon: LucideIcon; place: string; text: string }[] = [
  { icon: HandHelping, place: "市民など", text: "お願いを文書で出す" },
  { icon: MessagesSquare, place: "委員会", text: "中身を話し合う" },
  { icon: Hand, place: "本会議", text: "受け入れるか決める" },
];

/** 「請願」のページの中身。何が求められ、どうなったかを年ごとに並べる */
export async function PetitionList({
  tag,
  result,
  year: askedYear,
}: {
  /** 絞っているテーマの id（知らない id なら絞らない） */
  tag?: string;
  /** 絞っている結果 */
  result?: string;
  /** 見ている年（西暦）。請願の無い年なら、いちばん新しい年 */
  year?: string;
}) {
  const [all, tags, level] = await Promise.all([
    getPetitions(),
    getThemeTags(),
    getDifficultyLevel(),
  ]);
  const theme = tags.find((t) => t.id === tag);
  const results = countResults(all);
  const picked = theme
    ? undefined
    : results.find((r) => r.label === result)?.label;
  const shown = all.filter((p) =>
    theme
      ? p.tags.some((t) => t.id === theme.id)
      : !picked || p.result === picked
  );
  const groups = groupPetitionsByYear(shown);
  const group = groups.find((g) => String(g.year) === askedYear) ?? groups[0];
  const titles = await getBillHeadlines(
    group?.petitions.map((p) => p.id) ?? []
  );
  const by = { tag: theme?.id, result: picked };
  // 自分で選んだ年だけ、人に送る住所に入れる
  const pickedYear =
    group && String(group.year) === askedYear ? group.year : undefined;
  // 残りが 1 件だけなら、畳んでも短くならない
  const count = group?.petitions.length ?? 0;
  const first = count <= FIRST + 1 ? count : FIRST;
  const what = theme
    ? `「${splitThemeLabel(theme.label).text}」の請願`
    : picked
      ? `「${picked}」の請願`
      : "すべての請願";
  return (
    // 絞り方や説明の詳しさが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      wide
      key={`${theme?.id ?? picked}:${group?.year}:${level}`}
      end={
        <>
          <PageShare
            message={`${pickedYear ? `${eraYear(pickedYear)}の、` : ""}${what}と、その結果`}
            path={
              theme || picked || pickedYear
                ? routes.petitionsBy({ ...by, year: pickedYear })
                : routes.petitions()
            }
          />
          <FoldCard
            id="petitions-notes"
            heading="この一覧の作り方"
            level={3}
            size="lg"
            gist="載せている時期と、陳情との違い"
          >
            <ul className="flex list-disc flex-col gap-1 pr-1 pl-6 text-sm leading-relaxed">
              <li>
                令和元年の第2回定例会からあとに、市会にかかった請願です。年は、出された定例会の年です。
              </li>
              <li>
                議員の紹介が要らない「陳情」は、本会議で採決しないので載せていません。
              </li>
              <li>
                「採択を求めた会派」は、賛否の記録がある令和2年9月の本会議からあとのものに出しています。
              </li>
            </ul>
          </FoldCard>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">
            <Phrased text="請願（市民からのお願い）" />
          </h1>
          <p className="leading-relaxed">
            <Phrased text="市民などが、市会議員の紹介をもらって市会に出したお願いです。何が求められ、どうなったかが分かります。" />
          </p>
          <Steps />
          <TextLink href={routes.guide()}>
            議案と請願が決まるまでを、くわしく見る
          </TextLink>
          <TextLink href={routes.searchByKind("petition")}>
            年・結果・テーマを組み合わせて、請願を探す
          </TextLink>
        </div>

        <div className="flex flex-col gap-6 wide:grid wide:grid-cols-2 wide:items-start">
          <ResultNav results={results} current={picked} />

          <ThemeCountNav
            id="petitions-themes"
            counts={countThemes(all, tags)}
            activeTagId={theme?.id}
            hrefOf={(id) => routes.petitionsBy({ tag: id })}
          />
        </div>

        <section
          aria-labelledby={PETITIONS_LIST_ANCHOR}
          className="flex flex-col gap-3"
        >
          <h2
            id={PETITIONS_LIST_ANCHOR}
            tabIndex={-1}
            className="text-lg font-bold outline-hidden"
          >
            <Phrased text={`${what}（${shown.length}件）`} />
          </h2>
          <p className="text-sm">
            <Phrased
              text={`${level === "hard" ? "市会の資料にある請願の件名です。出した人の求めで" : "出した人が求めていることを、短くまとめた題で"}、このサイトの意見ではありません。`}
            />
          </p>
          {(theme || picked) && (
            <TextLink href={`${routes.petitions()}#${PETITIONS_LIST_ANCHOR}`}>
              すべての請願に戻す
            </TextLink>
          )}
          {group && (
            <>
              <YearNav
                years={countYears(
                  shown.map(petitionYear),
                  all.map(petitionYear)
                )}
                current={group.year}
                hrefOf={(year) => routes.petitionsBy({ ...by, year })}
              />
              <h3 className="text-base font-bold">
                <Phrased
                  text={`${withWesternYear(eraYear(group.year))}の${group.petitions.length}件`}
                />
              </h3>
              <p className="text-sm">
                <Phrased text={group.gist} />
              </p>
              <Rows
                petitions={group.petitions.slice(0, first)}
                titles={titles}
              />
              <MoreRows
                id="petitions-more"
                petitions={group.petitions.slice(first)}
                titles={titles}
                boxed
              />
            </>
          )}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] gap-2">
            <JumpBackLink targetId={PETITIONS_LIST_ANCHOR}>
              ほかの年を選ぶ
            </JumpBackLink>
            <JumpBackLink targetId={RESULTS_ID}>
              結果やテーマを選び直す
            </JumpBackLink>
          </div>
        </section>
      </div>
    </PageBody>
  );
}

/** 年ごとの数の棒。押すと、下の一覧をその年にする */
function YearNav({
  years,
  current,
  hrefOf,
}: {
  years: readonly YearCount[];
  current: number;
  hrefOf: (year: number) => string;
}) {
  if (years.filter((y) => y.count > 0).length < 2) return null;
  const max = Math.max(...years.map((y) => y.count));
  return (
    <nav
      aria-label="年を選ぶ"
      className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4 print:hidden"
    >
      <p className="flex items-center gap-2 text-base font-bold">
        <Pointer
          className="size-5 shrink-0 text-primary-accent"
          aria-hidden="true"
        />
        <span>
          <Phrased text="年を押すと、その年の請願を出します" />
        </span>
      </p>
      {/* relative：読み上げ用の「件」（absolute）で、ページが横に動くのを防ぐ */}
      <div
        role="list"
        className="relative flex gap-1 overflow-x-auto large-font:max-[359px]:grid large-font:max-[359px]:grid-cols-4"
      >
        {years.map((y) => (
          <div
            role="listitem"
            key={y.year}
            className="flex min-w-[1.6rem] flex-1"
          >
            {y.count > 0 ? (
              <Link
                href={hrefOf(y.year) as Route}
                rel={crawlRel(hrefOf(y.year))}
                aria-current={y.year === current ? "page" : undefined}
                className={`w-full overflow-hidden rounded-lg border border-mirai-press-border pt-1 ${
                  y.year === current
                    ? "bg-white ring-3 ring-primary-accent ring-inset"
                    : "bg-mirai-press hover:bg-mirai-press-hover"
                }`}
              >
                <YearBar {...y} max={max} selected={y.year === current} short />
              </Link>
            ) : (
              <span className="w-full rounded-lg border border-dashed border-mirai-border pt-1">
                <YearBar {...y} max={max} short />
              </span>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}

function Rows({
  petitions,
  titles,
}: {
  petitions: readonly Petition[];
  titles: Awaited<ReturnType<typeof getBillHeadlines>>;
}) {
  return (
    <div role="list" className={ROW_LIST_CLASS}>
      {petitions.map((petition) => (
        <Row
          key={petition.id}
          petition={petition}
          bill={titles.get(petition.id)}
        />
      ))}
    </div>
  );
}

/** 残りの請願。多い年は、一度に開く数を区切る */
function MoreRows({
  id,
  petitions,
  titles,
  boxed = false,
}: {
  id: string;
  petitions: readonly Petition[];
  titles: Awaited<ReturnType<typeof getBillHeadlines>>;
  boxed?: boolean;
}) {
  if (petitions.length === 0) return null;
  return (
    <RestFold id={id} label={`残りの${petitions.length}件`} boxed={boxed}>
      <Rows petitions={petitions.slice(0, STEP)} titles={titles} />
      <MoreRows
        id={`${id}-${STEP}`}
        petitions={petitions.slice(STEP)}
        titles={titles}
      />
    </RestFold>
  );
}

function Row({
  petition,
  bill,
}: {
  petition: Petition;
  bill: Parameters<typeof BillLinkRow>[0]["bill"] | undefined;
}) {
  if (!bill) return null;
  const note = oppositionNote(getBillVotes(petition.id));
  return (
    <BillLinkRow
      bill={bill}
      meta={`${petition.sessionName}・${petition.bill_number ?? "請願"}`}
      notes={note ? [note] : []}
    />
  );
}

/** 出してから決まるまでの 3 つの段を、絵と矢印で */
function Steps() {
  return (
    <ol className="grid grid-cols-3 gap-2 rounded-2xl border border-mirai-panel bg-white p-3 big-text:grid-cols-1 large-font:max-[359px]:grid-cols-1">
      {STEPS.map(({ icon: Icon, place, text }, i) => (
        <li
          key={place}
          className="relative flex flex-col items-center gap-1 text-center"
        >
          <Icon className="size-8 text-primary-accent" aria-hidden />
          {i < STEPS.length - 1 && (
            <ArrowRight
              aria-hidden
              className="absolute top-1.5 -right-3.5 size-5 text-primary-accent big-text:hidden large-font:max-[359px]:hidden"
            />
          )}
          <span className="text-sm font-bold">{`${i + 1} ${place}`}</span>
          <span className="text-sm leading-snug">
            <Phrased text={text} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** 結果ごとの数の棒。押すと、下の一覧をその結果だけにする */
function ResultNav({
  results,
  current,
}: {
  results: readonly { label: string; count: number }[];
  current?: string;
}) {
  const max = Math.max(1, ...results.map((r) => r.count));
  return (
    <nav
      aria-labelledby={RESULTS_ID}
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2
        id={RESULTS_ID}
        tabIndex={-1}
        className="text-lg font-bold outline-hidden"
      >
        <IconLabel icon={ChartBarBig}>結果で選ぶ</IconLabel>
      </h2>
      <div role="list" className="flex flex-col gap-2">
        {results.map(({ label, count }) => (
          <div role="listitem" key={label}>
            <Link
              href={routes.petitionsBy({ result: label }) as Route}
              aria-current={label === current ? "page" : undefined}
              className={`flex min-h-12 flex-col gap-1 rounded-xl px-3 py-2.5 ${
                label === current ? PRESS_SELECTED_CLASS : PRESS_CLASS
              }`}
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
                <span>{label}</span>
                <span>{`${count}件`}</span>
              </span>
              <span aria-hidden="true" className="block h-3 w-full">
                <span
                  className={`block h-full rounded-r-full [print-color-adjust:exact] forced-colors:bg-[CanvasText] ${
                    label === current
                      ? "bg-primary-foreground"
                      : "bg-mirai-mark"
                  }`}
                  style={{ width: `${Math.max((count / max) * 100, 1)}%` }}
                />
              </span>
              {PETITION_RESULT_NOTES[label] && (
                <span className="text-sm">
                  <Phrased text={PETITION_RESULT_NOTES[label]} />
                </span>
              )}
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}
