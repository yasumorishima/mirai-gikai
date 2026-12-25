import { ArrowRight, Coins, FileText, HandCoins, Pointer } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  type Budget,
  type BudgetGroup,
  fiscalYearName,
  formatOku,
  groupRows,
  INCOME_GROUPS,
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
  return (
    // 年度が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <div key={budget.fiscalYear} className="flex flex-col gap-6">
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
          </p>
        </div>
        <Groups groups={spending} />
        <JumpBackLink targetId={YEARS_ID}>年度を選び直す</JumpBackLink>
      </section>

      <details
        id="money-income"
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2 className="text-lg font-bold">
            <IconLabel icon={Coins}>{`どこから入るか（${year}）`}</IconLabel>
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
          <Groups groups={income} />
        </div>
      </details>

      <Link
        href={routes.billDetail(budget.billId)}
        className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-3 text-base font-bold ${PRESS_CLASS}`}
      >
        <IconLabel icon={FileText}>
          <Phrased text={`${year}の予算の議案を読む`} />
        </IconLabel>
        <ArrowRight
          className="size-5 shrink-0 text-primary-accent"
          aria-hidden
        />
      </Link>

      <details
        id="money-names"
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2 className="text-lg font-bold">この図の作り方</h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          <span className="text-sm text-mirai-text">
            <Phrased text="まとめ方と、入っていないお金" />
          </span>
        </summary>
        <div className="flex flex-col gap-4 px-4 pb-4 text-sm leading-relaxed md:px-6">
          <ul className="flex list-disc flex-col gap-1 pl-5">
            <li>議案の表の額を、このサイトで近い仕事どうしにまとめました。</li>
            <li>
              年度の初めの予算です。途中で変えた分（補正予算）は入っていません。
            </li>
            <li>
              国民健康保険や水道、市営バス・地下鉄などは別の会計なので、入っていません。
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
      </details>
    </div>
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
                className={`flex min-h-12 flex-col justify-center gap-1 rounded-xl border px-3 py-1.5 text-sm font-bold ${
                  selected
                    ? "border-primary-accent bg-white ring-2 ring-primary-accent ring-inset"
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

function Bar({ ratio }: { ratio: number }) {
  return (
    <span aria-hidden="true" className="block h-3 w-full">
      <span
        className="block h-full rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        style={{ width: `${Math.max(ratio * 100, 1)}%` }}
      />
    </span>
  );
}

function Groups({ groups }: { groups: readonly BudgetGroup[] }) {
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
            <p className="ml-auto flex items-baseline gap-3">
              <span className="text-base">{formatOku(yen)}</span>
              <span className="min-w-[5rem] text-right text-lg font-bold">
                <span className="sr-only">1万円のうち</span>
                {`${per10000.toLocaleString()}円`}
              </span>
            </p>
          </div>
          <Bar ratio={yen / max} />
          <p className="text-sm text-mirai-text">
            <Phrased text={note} />
          </p>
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
                <span>{name}</span>
                <span className="shrink-0">{formatOku(yen)}</span>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </section>
  );
}
