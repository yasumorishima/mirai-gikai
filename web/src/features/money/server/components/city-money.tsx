import {
  CalendarSync,
  ChartColumn,
  Coins,
  FileText,
  HandCoins,
  Pointer,
  ReceiptJapaneseYen,
  Wallet,
} from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import { FoldGroup } from "@/components/fold-group";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { KEEP_FOLDS } from "@/components/keep-folds";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  type AccountGroup,
  type Budget,
  type BudgetChange,
  type BudgetGroup,
  comparableBudget,
  compareSpent,
  fiscalYearName,
  formatDiff,
  formatOku,
  type GroupTrend,
  groupAccounts,
  groupRows,
  groupTrends,
  INCOME_GROUPS,
  type Settlement,
  SPENDING_GROUPS,
} from "../../shared/utils/budget-view";

const CHART_ID = "money-spending";
const YEARS_ID = "money-years";

/** 「市のお金」のページの中身。1 年度の予算を、使うお金・入るお金の棒で見せる */
export function CityMoney({
  budget,
  budgets,
}: {
  budget: Budget;
  budgets: readonly Budget[];
}) {
  const year = fiscalYearName(budget.fiscalYear);
  const spending = groupRows(budget.spending, SPENDING_GROUPS, budget.total);
  const income = groupRows(budget.income, INCOME_GROUPS, budget.total);
  // 前の年度との差（表の分け方が変わった年度は出さない）
  const before = comparableBudget(budgets, budget);
  const yenBefore =
    before &&
    new Map(
      [
        ...groupRows(before.spending, SPENDING_GROUPS, before.total),
        ...groupRows(before.income, INCOME_GROUPS, before.total),
      ].map((g) => [g.label, g.yen])
    );
  const hasBefore = budgets.some((b) => b.fiscalYear === budget.fiscalYear - 1);
  const accounts = groupAccounts(budget.accounts);
  return (
    // 年度が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      key={budget.fiscalYear}
      end={
        <>
          <PageShare
            message={`横浜市の${year}の予算`}
            path={routes.money(budget.fiscalYear)}
          />
          <FoldCard
            id="money-names"
            heading="この図の作り方"
            gist="まとめ方と、入っていないお金"
            level={3}
            size="lg"
          >
            <div className="flex flex-col gap-4 px-1 text-sm leading-relaxed">
              <ul className="flex list-disc flex-col gap-1 pl-5">
                <li>
                  議案の表の額を、このサイトで近い仕事どうしにまとめました。
                </li>
                <li>
                  上の「何に使うか」「どこから入るか」は、年度の初めの予算です。途中で変えた分（補正予算）は入っていません。
                </li>
                <li>
                  国民健康保険や水道、市営バス・地下鉄などは別の会計なので、上の2つの図には入っていません。
                </li>
                <li>
                  水道・下水道・市営バス・地下鉄・病院などの額は、日々の運営の支出と、設備などの支出（資本的支出）を足したものです。
                </li>
                <li>
                  前の年度との差には、仕事が別の局に移った分も入ることがあります。
                </li>
                <li>
                  市の組織や表の分け方が変わると、同じ仕事が別のまとまりに入ることがあります。令和6年度からは、「市役所・区役所など」に、GREEN×EXPO（国際園芸博覧会）や脱炭素の事業も入っています。
                </li>
                <li>
                  市が貸したお金の返済として入るお金（貸付金元利収入）は、令和2年度が478億円、3年度が2,270億円、4年度が1,492億円でした。年度の大きさを比べるときは、この分の違いもあります。
                </li>
              </ul>
              <GroupSources title="使うお金" groups={spending} />
              <GroupSources title="入るお金" groups={income} />
            </div>
          </FoldCard>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">市のお金</h1>
          <p className="leading-relaxed">
            <Phrased text="福祉や教育、道路など、市の基本的な仕事に使うお金（一般会計）の、1年間の予算です。市会の議案で決まりました。" />
          </p>
        </div>

        <YearNav budget={budget} budgets={budgets} />

        <section
          aria-labelledby={CHART_ID}
          className="flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-4 md:p-6"
        >
          <div className="flex flex-col gap-1">
            <h2 id={CHART_ID} className="text-lg font-bold">
              <IconLabel icon={HandCoins}>{`何に使うか（${year}）`}</IconLabel>
            </h2>
            <p className="text-3xl font-bold">{formatOku(budget.total)}</p>
            <p className="text-sm text-mirai-text">
              <Phrased text="右の数は、全体を1万円とすると、そのうちいくらになるかです。" />
              {before && (
                <Phrased text="「前の年度との差」は、年度の初めの予算どうしの差です。仕事の量だけでなく、貸し借りするお金の額や、担当する局の変更でも変わります。" />
              )}
              {!before && hasBefore && (
                <Phrased text="この年度は、市の組織と表の分け方が変わったので、前の年度との差は出していません。" />
              )}
            </p>
          </div>
          <Groups groups={spending} yenBefore={yenBefore} />
          <JumpBackLink targetId={YEARS_ID}>年度を選び直す</JumpBackLink>
        </section>

        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">
            <Phrased text={`${year}の予算を、もっと見る`} />
          </h2>
          <FoldGroup>
            <Trends trends={groupTrends(budgets)} />

            <details
              id="money-income"
              className="rounded-2xl border border-mirai-panel bg-white"
            >
              <summary className={FOLD_SUMMARY_GIST_CLASS}>
                <h2 className="text-lg font-bold">
                  <IconLabel icon={Coins}>どこから入るか</IconLabel>
                </h2>
                <span className="row-span-2">
                  <FoldMark />
                </span>
                <span className="text-sm text-mirai-text">
                  <Phrased
                    text={income
                      .slice(0, 3)
                      .map((g) => `${g.label}${formatOku(g.yen)}`)
                      .join("、")}
                  />
                </span>
              </summary>
              <div className="px-4 pb-4 md:px-6">
                <Groups groups={income} yenBefore={yenBefore} />
              </div>
            </details>

            {budget.changes.length > 0 && <Changes budget={budget} />}
            {budget.settlement && (
              <Settled
                budget={budget}
                settlement={budget.settlement}
                year={year}
              />
            )}
            {accounts.length > 0 && <Accounts groups={accounts} />}

            <Link
              href={routes.billDetail(budget.billId)}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
            >
              <IconLabel icon={FileText}>
                <Phrased text={`${year}の予算の議案を読む`} />
              </IconLabel>
              <RowArrow />
            </Link>
          </FoldGroup>
        </div>
      </div>
    </PageBody>
  );
}

function YearNav({
  budget,
  budgets,
}: {
  budget: Budget;
  budgets: readonly Budget[];
}) {
  const years = [...budgets].sort((a, b) => a.fiscalYear - b.fiscalYear);
  const max = Math.max(...years.map((b) => b.total));
  return (
    <nav
      aria-labelledby={YEARS_ID}
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
    >
      <h2
        id={YEARS_ID}
        tabIndex={-1}
        className="text-lg font-bold outline-hidden"
      >
        年度ごとの大きさ
      </h2>
      <p className="flex items-center gap-2 text-sm font-bold print:hidden">
        <Pointer className="size-5 shrink-0 text-primary-accent" aria-hidden />
        <span>
          <Phrased text="年度を押すと、下の図が変わります" />
        </span>
      </p>
      <div role="list" className="flex flex-col gap-1.5">
        {years.map(({ fiscalYear, total }) => {
          const selected = fiscalYear === budget.fiscalYear;
          return (
            <div role="listitem" key={fiscalYear}>
              <Link
                // 変わった図が見える所へ飛ぶ
                href={`${routes.money(fiscalYear)}#${CHART_ID}` as Route}
                aria-current={selected ? "page" : undefined}
                {...KEEP_FOLDS}
                className={`flex min-h-12 flex-col justify-center gap-1 rounded-xl border px-3 py-1.5 text-sm font-bold ${
                  selected
                    ? "border-primary-accent bg-white ring-2 ring-primary-accent ring-inset forced-colors:border-4 forced-colors:border-[Highlight]"
                    : "border-mirai-press-border bg-mirai-press hover:bg-mirai-press-hover"
                }`}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>{fiscalYearName(fiscalYear)}</span>
                  <span>{formatOku(total)}</span>
                </span>
                <Bar ratio={total / max} />
              </Link>
            </div>
          );
        })}
      </div>
      <p className="text-sm text-mirai-text">
        <Phrased text="令和3・4年度は、市が貸したお金の返済が多く入るので、その分、総額が大きくなっています。" />
      </p>
    </nav>
  );
}

function Bar({
  ratio,
  isPlan = false,
}: {
  ratio: number;
  /** 決算の図の、予算の棒（実際のお金の青と分けて灰色に） */
  isPlan?: boolean;
}) {
  return (
    <span aria-hidden="true" className="block h-3 w-full">
      <span
        className={`block h-full rounded-r-full [print-color-adjust:exact] ${
          isPlan
            ? "bg-mirai-panel forced-colors:bg-[GrayText]"
            : "bg-mirai-mark forced-colors:bg-[CanvasText]"
        }`}
        style={{ width: `${Math.max(ratio * 100, 1)}%` }}
      />
    </span>
  );
}

/** 分野ごとに、年度の初めの予算を年の順に並べた小さな棒の図 */
function Trends({ trends }: { trends: readonly GroupTrend[] }) {
  const years = trends[0]?.years ?? [];
  if (years.length < 2) return null;
  const [first, last] = [years[0], years[years.length - 1]];
  const newTable = years.find((y) => y.isNewTable);
  return (
    <details
      id="money-trends"
      className="rounded-2xl border border-mirai-panel bg-white"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={ChartColumn}>
            <Phrased text="分野ごとの移り変わり" />
          </IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased
            text={`${fiscalYearName(first.fiscalYear)}から${fiscalYearName(last.fiscalYear)}まで`}
          />
        </span>
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4 md:px-6">
        <div className="flex flex-col gap-1 text-sm leading-relaxed">
          <p>
            <Phrased text="年度の初めの予算です。棒の上の数は、億円です。棒の高さは、それぞれの分野の中で比べたものです。" />
          </p>
          {newTable && (
            <p>
              <Phrased
                text={`点線の所（${fiscalYearName(newTable.fiscalYear)}）で、市の組織と表の分け方が変わりました。点線の左と右は、そのままは比べられません。`}
              />
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {trends.map(({ label, years }) => (
            <section
              key={label}
              className="flex break-inside-avoid flex-col gap-2 border-t border-mirai-border pt-3"
            >
              <h3 className="font-bold">{label}</h3>
              <ol className="flex items-stretch text-xs large-font:max-[499px]:text-[0.625rem] big-text:max-[499px]:text-[0.625rem]">
                {years.map((y) => (
                  <li
                    key={y.fiscalYear}
                    // 上から数・棒・年度。読み上げは「令和8年度 4,433億円」の順になるよう、並びを逆に書く
                    className={`flex min-w-0 flex-1 flex-col-reverse items-center gap-1 ${
                      y.isNewTable
                        ? "border-l-2 border-dashed border-mirai-panel"
                        : ""
                    }`}
                  >
                    <span className="whitespace-nowrap">
                      <span className="sr-only">
                        {fiscalYearName(y.fiscalYear)}
                      </span>
                      <span aria-hidden="true">{`${y.fiscalYear - 2018}年度`}</span>
                    </span>
                    <span className="flex h-20 w-full flex-col items-center justify-end border-b border-mirai-panel">
                      <span className="font-bold tabular-nums">
                        {Math.round(y.yen / 1e8).toLocaleString()}
                        <span className="sr-only">億円</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-3/5 max-w-10 rounded-t-sm bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                        style={{ height: `${Math.max(y.percent * 0.75, 1)}%` }}
                      />
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
        <p className="text-sm leading-relaxed">
          <Phrased text="「経済・文化・スポーツ」が令和3・4年度に多いのは、ほとんどが議案の表の「経済費」の増えた分です。この2つの年度は、市が貸したお金の返済として入る額も多くなっています。" />
        </p>
      </div>
    </details>
  );
}

/** 年度の途中で変えた分（補正予算）。始めの額から、上から下へ順に */
function Changes({ budget }: { budget: Budget }) {
  const { changes, total } = budget;
  const last = changes[changes.length - 1].total;
  const max = Math.max(...changes.map((c) => Math.abs(c.yen)));
  return (
    <details
      id="money-changes"
      className="rounded-2xl border border-mirai-panel bg-white"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={CalendarSync}>
            <Phrased text="途中で変えた分" />
          </IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased
            text={`これまでに${changes.length}回変えて、${formatOku(total)}から${formatOku(last)}に`}
          />
        </span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4 md:px-6">
        <p className="text-sm leading-relaxed">
          <Phrased text="1年の途中で、給付金や人件費などのために、予算を変えることがあります（補正予算）。棒は、1回に変えた額の大きさです。押すと、その議案を読めます。" />
        </p>
        <TotalStep label="年度の初め" yen={total} />
        {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
        <div
          role="list"
          className="ml-4 flex flex-col gap-2 border-l-4 border-mirai-border pl-4"
        >
          {changes.map((change) => (
            <div role="listitem" key={change.number}>
              <ChangeLink change={change} max={max} />
            </div>
          ))}
        </div>
        <TotalStep label={`第${changes.length}号のあと`} yen={last} />
        {budget.moreChanges && (
          <p className="text-sm">
            <Phrased text="このあとにも変えた分があります。準備ができたら載せます。" />
          </p>
        )}
      </div>
    </details>
  );
}

function TotalStep({ label, yen }: { label: string; yen: number }) {
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl border border-mirai-panel px-3 py-2 font-bold">
      <span>{label}</span>
      <span className="text-xl">{formatOku(yen)}</span>
    </p>
  );
}

function ChangeLink({ change, max }: { change: BudgetChange; max: number }) {
  return (
    <Link
      href={routes.billDetail(change.billId)}
      className={`flex break-inside-avoid flex-col gap-1 rounded-xl px-3 py-2 ${PRESS_CLASS}`}
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold big-text:[overflow-wrap:anywhere]">
        <span>{`第${change.number}号`}</span>
        <span>
          {`約${formatOku(Math.abs(change.yen))}${change.yen < 0 ? "減らす" : "増やす"}`}
        </span>
      </span>
      <Bar ratio={Math.abs(change.yen) / max} />
      <span className="text-sm leading-relaxed">
        <Phrased text={change.title} />
      </span>
    </Link>
  );
}

/** 決算。予算と、実際に入ったお金・使ったお金を同じ物差しの棒で並べる */
function Settled({
  budget,
  settlement,
  year,
}: {
  budget: Budget;
  settlement: Settlement;
  year: string;
}) {
  const { billId, planned, income, spent, carried, unused } = settlement;
  const groups = compareSpent(budget, settlement);
  const max = Math.max(planned, income, spent);
  const groupMax = Math.max(...groups.flatMap((g) => [g.planned, g.spent]));
  const steps = [
    { label: "年度の初めの予算", yen: budget.total, isPlan: true },
    {
      label: "使えることになったお金",
      note: "途中で変えた分と、前の年度から回した分も入れた予算",
      yen: planned,
      isPlan: true,
    },
    { label: "実際に入ったお金", yen: income },
    { label: "実際に使ったお金", yen: spent },
  ];
  return (
    <details
      id="money-settlement"
      className="rounded-2xl border border-mirai-panel bg-white"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={ReceiptJapaneseYen}>
            <Phrased text="実際に使ったお金" />
          </IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased
            text={`使えることになった${formatOku(planned)}のうち、${formatOku(spent)}を使いました`}
          />
        </span>
      </summary>
      <div className="flex flex-col gap-5 px-4 pb-4 md:px-6">
        <p className="text-sm leading-relaxed">
          <Phrased text="1年が終わったあとに、実際に入ったお金と使ったお金をまとめたものを「決算」といいます。市会が確かめて、認めます。" />
        </p>
        <ol className="flex flex-col gap-3">
          {steps.map(({ label, note, yen, isPlan }) => (
            <li key={label} className="flex break-inside-avoid flex-col gap-1">
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
                <span>{label}</span>
                <span className="ml-auto text-lg">{formatOku(yen)}</span>
              </span>
              <Bar ratio={yen / max} isPlan={isPlan} />
              {note && (
                <span className="text-sm text-mirai-text">
                  <Phrased text={note} />
                </span>
              )}
            </li>
          ))}
        </ol>
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">
            <Phrased text="使えることになったお金の、残り" />
          </h3>
          <dl className="grid gap-2 md:grid-cols-2">
            {[
              { label: "次の年度に回して使う分", yen: carried },
              { label: "使わずに終わった分", yen: unused },
            ].map(({ label, yen }) => (
              <div
                key={label}
                className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl border border-mirai-panel px-3 py-2"
              >
                <dt>{label}</dt>
                <dd className="ml-auto text-lg font-bold">{formatOku(yen)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-bold">何に使ったか</h3>
          <p className="text-sm leading-relaxed">
            <Phrased text="灰色の細い棒が年度の初めの予算、青い棒が実際に使ったお金です。途中で予算を変えたり、次の年度に回したりするので、差が出ます。" />
          </p>
          <ol className="flex flex-col">
            {groups.map(({ label, planned, spent }) => (
              <li
                key={label}
                className="flex break-inside-avoid flex-col gap-1 border-t border-mirai-border py-3 first:border-t-0"
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-bold">{label}</span>
                  <span className="ml-auto flex flex-wrap items-baseline justify-end gap-x-3">
                    <span className="text-sm">{`予算 ${formatOku(planned)}`}</span>
                    <span className="font-bold">{`使った ${formatOku(spent)}`}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="block h-1.5 w-full">
                  <span
                    className="block h-full rounded-r-full bg-mirai-panel [print-color-adjust:exact] forced-colors:bg-[GrayText]"
                    style={{
                      width: `${Math.max((planned / groupMax) * 100, 1)}%`,
                    }}
                  />
                </span>
                <Bar ratio={spent / groupMax} />
              </li>
            ))}
          </ol>
        </section>
        <Link
          href={routes.billDetail(billId)}
          className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
        >
          <IconLabel icon={FileText}>
            <Phrased text={`${year}の決算の議案を読む`} />
          </IconLabel>
          <RowArrow />
        </Link>
      </div>
    </details>
  );
}

/** 一般会計と分けて扱うお金。どの棒も同じ物差し */
function Accounts({ groups }: { groups: readonly AccountGroup[] }) {
  const all = groups.flatMap((g) => g.accounts);
  const max = Math.max(...all.map((a) => a.yen));
  return (
    <details
      id="money-accounts"
      className="rounded-2xl border border-mirai-panel bg-white"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={Wallet}>
            <Phrased text="ほかの会計" />
          </IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased
            text={`国民健康保険や水道、市営地下鉄など、別の財布が${all.length}個`}
          />
        </span>
      </summary>
      <div className="flex flex-col gap-5 px-4 pb-4 md:px-6">
        <p className="text-sm leading-relaxed">
          <Phrased text="保険料や料金などで動かす仕事は、お金を分けて扱います。棒はどれも同じ物差しです。押すと、その議案を読めます。会計どうしでお金を移すことがあるので、足した額は出していません。「借りたお金の返済」には、上の図の返済の分も入っています。" />
        </p>
        {groups.map((group) => (
          <section key={group.label} className="flex flex-col gap-2">
            <h3 className="font-bold">{group.label}</h3>
            <div role="list" className="grid gap-2 md:grid-cols-2">
              {group.accounts.map(({ billId, label, note, yen }) => (
                <div role="listitem" key={billId} className="*:h-full">
                  <Link
                    href={routes.billDetail(billId)}
                    className={`flex break-inside-avoid flex-col gap-1 rounded-xl px-3 py-2 ${PRESS_CLASS}`}
                  >
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
                      <span>
                        <Phrased text={label} />
                      </span>
                      <span className="ml-auto">{formatOku(yen)}</span>
                    </span>
                    <Bar ratio={yen / max} />
                    {note && (
                      <span className="text-sm">
                        <Phrased text={note} />
                      </span>
                    )}
                  </Link>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </details>
  );
}

function Groups({
  groups,
  yenBefore,
}: {
  groups: readonly BudgetGroup[];
  /** 前の年度の額（まとめの名前 → 円）。くらべられなければ null */
  yenBefore: ReadonlyMap<string, number> | null;
}) {
  const max = Math.max(...groups.map((g) => g.yen));
  return (
    <ol className="flex flex-col">
      {groups.map(({ label, note, yen, per10000 }) => (
        <li
          key={label}
          className="flex break-inside-avoid flex-col gap-1 border-t border-mirai-border py-3 first:border-t-0"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-base font-bold">{label}</h3>
            <p className="ml-auto flex flex-wrap items-baseline justify-end gap-x-3">
              <span className="text-base">{formatOku(yen)}</span>
              <span className="min-w-[5rem] text-right text-lg font-bold">
                <span className="sr-only">1万円のうち</span>
                {`${per10000.toLocaleString()}円`}
              </span>
            </p>
          </div>
          <Bar ratio={yen / max} />
          <div className="flex flex-wrap justify-between gap-x-3 text-sm text-mirai-text">
            <p>
              <Phrased text={note} />
            </p>
            {yenBefore && (
              <p className="ml-auto">
                {`前の年度と${formatDiff(yen - (yenBefore.get(label) ?? 0))}`}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** まとめる前の、議案の表の名前と額 */
function GroupSources({
  title,
  groups,
}: {
  title: string;
  groups: readonly BudgetGroup[];
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-bold">{`${title}：議案の表の名前`}</h3>
      <dl className="flex flex-col gap-2">
        {groups.map(({ label, rows }) => (
          <div key={label} className="border-t border-mirai-border pt-2">
            <dt className="font-bold">{label}</dt>
            {rows.map(([name, yen]) => (
              <dd key={name} className="flex justify-between gap-3">
                <span className="min-w-0 break-all">{name}</span>
                <span className="shrink-0">{formatOku(yen)}</span>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  );
}
