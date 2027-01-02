import { Pointer, Search } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { FoldGroup } from "@/components/fold-group";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { RestFold } from "@/components/rest-fold";
import { RowArrow } from "@/components/row-arrow";
import { ROW_LIST_CLASS } from "@/components/row-list";
import { TextLink } from "@/components/text-link";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { PageSearchForm } from "@/features/bills/server/components/page-search-form";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { ThemeCountNav } from "@/features/bills/server/components/theme-count-nav";
import { getThemeTags } from "@/features/bills/server/loaders/get-bill-facts";
import { unreadOrdinanceBillIds } from "@/features/bills/server/loaders/get-ordinance-changes";
import { getResultLabel } from "@/features/bills/shared/utils/bill-result-label";
import { splitThemeLabel } from "@/features/bills/shared/utils/theme-label";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { countThemes } from "@/features/council-sessions/shared/utils/theme-counts";
import { Phrased } from "@/lib/phrase/phrased";
import { ORDINANCES_LIST_ANCHOR, routes } from "@/lib/routes";
import { YearStrip } from "../../client/components/year-strip";
import {
  groupOrdinancesByYear,
  ORDINANCE_ACTIONS,
  type Ordinance,
  type OrdinanceActionFilter,
  ordinancesWithAction,
  shortOrdinanceName,
  yearOf,
} from "../../shared/utils/ordinance-view";
import { findOrdinances, getOrdinances } from "../loaders/get-ordinances";
import { ACTION_ICONS } from "./action-icons";

const SEARCH_ID = "ordinances-search";

/** 年ごとに、初めに出す件数（ほかは畳む） */
const FIRST = 8;

/** 「残り」を 1 回開いたときに出す件数 */
const STEP = 20;

/** 「条例」のページの中身。市会で議案になった条例を、いちばん新しい議案の年ごとに並べる */
export async function OrdinanceList({
  tag,
  action,
  query,
}: {
  /** 絞っているテーマの id（知らない id なら絞らない） */
  tag?: string;
  /** 絞っている扱い（つくる・なくすなど） */
  action?: OrdinanceActionFilter;
  /** 打った言葉（そろえたもの）。無しは空 */
  query: string;
}) {
  const [all, tags, level] = await Promise.all([
    getOrdinances(),
    getThemeTags(),
    getDifficultyLevel(),
  ]);
  const act = query ? undefined : action;
  const theme = query || act ? undefined : tags.find((t) => t.id === tag);
  const shown = query
    ? await findOrdinances(query)
    : act
      ? ordinancesWithAction(all, act)
      : theme
        ? all.filter((o) => o.tags.some((t) => t.id === theme.id))
        : all;
  const unread = getUnreadBills(all);
  const years = yearsOf(all);
  const what = query
    ? `「${query}」が入っている条例`
    : act
      ? `「${act.label}」議案が出された条例`
      : theme
        ? `「${splitThemeLabel(theme.label).text}」の条例`
        : "すべての条例";
  return (
    // 絞り方や説明の詳しさが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      wide
      key={`${act?.id}:${theme?.id}:${query}:${level}`}
      end={
        <>
          {/* 言葉で探して何も無いときは、人に送る物が無い */}
          {(!query || shown.length > 0) && (
            <PageShare
              message={`${what === "すべての条例" ? "条例" : what}がいつ変わったかの一覧`}
              path={
                query
                  ? routes.ordinancesByWord(query)
                  : act
                    ? routes.ordinancesByAction(act.id)
                    : theme
                      ? routes.ordinancesByTag(theme.id)
                      : routes.ordinances()
              }
            />
          )}
          <FoldCard
            id="ordinances-notes"
            heading="この一覧の作り方"
            level={3}
            size="lg"
            gist="載せている条例と、いない条例"
          >
            <ul className="flex list-disc flex-col gap-1 pr-1 pl-6 text-sm leading-relaxed">
              <li>
                令和元年の第2回定例会からあとに、つくる・変える・なくす議案が市会に出された条例です。いまある条例のすべてではありません。
              </li>
              <li>
                「○○条例等の一部改正」のように、いくつかの条例をまとめて変える議案は、市の議案の
                PDF に書かれた条例のすべてに入れています。
              </li>
              {unread > 0 && (
                <li>
                  文字が読み取れず、変わる条例を確かめている議案が{unread}
                  件あります。その分は、名前の出ている条例にだけ入れています。
                </li>
              )}
              <li>名前が変わった条例は、いまの名前の1つにまとめています。</li>
              <li>否決された議案や、撤回された議案も数えています。</li>
            </ul>
          </FoldCard>
        </>
      }
    >
      <div className="flex flex-col gap-6">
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
          <PageSearchForm
            id="ordinance-q"
            action={routes.ordinances()}
            label="条例の名前や、変わったこと（例：公園、保育、手数料）"
            title="探したい言葉を入れてください"
            query={query}
          />
        </section>

        <div className="flex flex-col gap-6 wide:grid wide:grid-cols-2 wide:items-start">
          <ActionNav ordinances={all} current={act} />

          <ThemeCountNav
            id="ordinances-themes"
            counts={countThemes(all, tags)}
            activeTagId={theme?.id}
            hrefOf={routes.ordinancesByTag}
          />
        </div>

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
          {(query || theme || act) && (
            <TextLink href={`${routes.ordinances()}#${ORDINANCES_LIST_ANCHOR}`}>
              すべての条例に戻す
            </TextLink>
          )}
          {shown.length === 0 ? (
            <p className="rounded-2xl border border-mirai-panel bg-white p-4 leading-relaxed">
              <Phrased text="見つかりませんでした。言葉を短くするか、ほかの言い方で探してください。令和元年からあとに議案になっていない条例は、載せていません。" />
            </p>
          ) : (
            <p className="text-sm">
              <Phrased
                text={`小さな棒は、載せている議案の年ごとの数です（下の数字は西暦の終わり2けた。${years[0]}年から${years[years.length - 1]}年まで）。どの条例も、いちばん新しい${act ? `「${act.label}」` : ""}議案の年に入れています。`}
              />
            </p>
          )}
          {shown.length > 0 && (
            <FoldGroup>
              {groupOrdinancesByYear(shown, act).map(
                ({ year, ordinances }, i) => (
                  <FoldCard
                    key={year}
                    id={`ordinances-${year}`}
                    level={3}
                    heading={withWesternYear(eraYear(year))}
                    gist={`${act ? `「${act.label}」議案が出された` : "議案になった"}条例${ordinances.length}件`}
                    // 探したときは少ないので、全部開いておく
                    open={i === 0 || query !== ""}
                  >
                    <Rows
                      ordinances={ordinances.slice(0, FIRST)}
                      years={years}
                    />
                    <MoreRows
                      id={`ordinances-${year}-more`}
                      ordinances={ordinances.slice(FIRST)}
                      years={years}
                    />
                  </FoldCard>
                )
              )}
            </FoldGroup>
          )}
          <JumpBackLink targetId={SEARCH_ID}>探し直す</JumpBackLink>
        </section>
      </div>
    </PageBody>
  );
}

/** 載せている議案のうち、PDF の文字が読めなかったもの */
const getUnreadBills = (ordinances: readonly Ordinance[]) =>
  new Set(
    ordinances.flatMap((o) =>
      o.bills.flatMap((b) => (unreadOrdinanceBillIds.has(b.id) ? [b.id] : []))
    )
  ).size;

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

/** 「つくる」「なくす」などの議案が出された条例だけにするボタン */
function ActionNav({
  ordinances,
  current,
}: {
  ordinances: readonly Ordinance[];
  current?: OrdinanceActionFilter;
}) {
  return (
    <nav
      aria-labelledby="ordinances-actions"
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2 id="ordinances-actions" className="text-lg font-bold">
        <IconLabel icon={Pointer}>
          <Phrased text="つくる・変える・なくすで選ぶ" />
        </IconLabel>
      </h2>
      <div
        role="list"
        className="grid grid-cols-2 gap-2 md:grid-cols-4 wide:grid-cols-2 big-text:grid-cols-1 large-font:max-[359px]:grid-cols-1"
      >
        {ORDINANCE_ACTIONS.map((action) => {
          const Icon = ACTION_ICONS[action.actions[0]];
          const selected = action.id === current?.id;
          return (
            <div role="listitem" key={action.id} className="flex">
              <Link
                href={routes.ordinancesByAction(action.id)}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-12 w-full items-center gap-2 rounded-xl px-3 py-2 ${selected ? PRESS_SELECTED_CLASS : PRESS_CLASS}`}
              >
                <Icon className="size-6 shrink-0" aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span className="font-bold leading-snug">
                    <Phrased text={action.label} />
                  </span>
                  <span className="text-sm">
                    {`${ordinancesWithAction(ordinances, action).length}件`}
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

/** 「残りの◯件」。多いときは、開くたびに少しずつ出す（一度に出すと、終わりまでが遠い） */
function MoreRows({
  id,
  ordinances,
  years,
}: {
  id: string;
  ordinances: readonly Ordinance[];
  years: readonly number[];
}) {
  if (ordinances.length === 0) return null;
  return (
    <RestFold id={id} label={`残りの${ordinances.length}件`}>
      <Rows ordinances={ordinances.slice(0, STEP)} years={years} />
      <MoreRows
        id={`${id}-${STEP}`}
        ordinances={ordinances.slice(STEP)}
        years={years}
      />
    </RestFold>
  );
}

function Rows({
  ordinances,
  years,
}: {
  ordinances: readonly Ordinance[];
  years: readonly number[];
}) {
  return (
    <div role="list" className={ROW_LIST_CLASS}>
      {ordinances.map((ordinance) => (
        <Row key={ordinance.name} ordinance={ordinance} years={years} />
      ))}
    </div>
  );
}

function Row({
  ordinance,
  years,
}: {
  ordinance: Ordinance;
  years: readonly number[];
}) {
  const latest = ordinance.bills[0];
  const counts = years.map(
    (year) => ordinance.bills.filter((b) => yearOf(b) === year).length
  );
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
              text={`議案${ordinance.bills.length}件・新しいのは${latest.sessionName}${latest.status === "rejected" ? `（${getResultLabel(latest) ?? "否決"}）` : ""}`}
            />
          </span>
          <YearStrip years={years} counts={counts} />
        </span>
        <RowArrow />
      </Link>
    </div>
  );
}
