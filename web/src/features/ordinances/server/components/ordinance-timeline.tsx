import { Pointer } from "lucide-react";
import { FoldCard } from "@/components/fold-card";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PageBody } from "@/components/layouts/page-body";
import { PRESS_CLASS } from "@/components/press-style";
import { TextLink } from "@/components/text-link";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { BillLinkRow } from "@/features/bills/server/components/bill-link-row";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { YearBar } from "@/features/bills/server/components/year-bars-nav";
import { getBillHeadlines } from "@/features/bills/server/loaders/get-bill-headlines";
import { getBillStarts } from "@/features/bills/server/loaders/get-bill-starts";
import type { BillHeadline } from "@/features/bills/server/repositories/bill-repository";
import { formatStartLine } from "@/features/bills/shared/utils/bill-start-dates";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import {
  isAlreadyDecided,
  type Ordinance,
  type OrdinanceChangeBill,
  splitOldYears,
  yearOf,
} from "../../shared/utils/ordinance-view";
import { ACTION_ICONS } from "./action-icons";

const TITLE_ID = "ordinance-name";
/** 初めから見せる議案の、およその数（古い年は畳む） */
const FIRST = 6;
const yearId = (year: number) => `ordinance-${year}`;

/** 1 つの条例の議案を、新しい年から線でつないで並べる */
export async function OrdinanceTimeline({
  ordinance,
  years,
}: {
  ordinance: Ordinance;
  /** 棒を並べる年（どの条例も同じ幅にする） */
  years: readonly number[];
}) {
  const { name, formerNames, bills } = ordinance;
  const [titles, level] = await Promise.all([
    getBillHeadlines(bills.map((b) => b.id)),
    getDifficultyLevel(),
  ]);
  const byYear = [...new Set(bills.map(yearOf))].map((year) => ({
    year,
    bills: bills.filter((b) => yearOf(b) === year),
  }));
  const { recent, old } = splitOldYears(byYear, FIRST);
  const max = Math.max(...byYear.map((y) => y.bills.length));
  return (
    // 説明の詳しさが変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      key={`${name}:${level}`}
      end={
        <PageShare
          message={`「${name}」の議案（年の順）`}
          path={routes.ordinance(name)}
        />
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-2">
          <TextLink href={routes.ordinances()}>条例の一覧へ</TextLink>
          <h1
            id={TITLE_ID}
            tabIndex={-1}
            className="text-2xl font-bold outline-hidden"
          >
            <Phrased text={name} />
          </h1>
          <p className="leading-relaxed">
            <Phrased
              text={`令和元年の第2回定例会からあとに、この条例をつくる・変える・なくす議案は、${bills.length}件出されました。`}
            />
          </p>
          {formerNames.length > 0 && (
            <p className="text-sm leading-relaxed">
              <Phrased
                text={`名前を変える議案が出された条例です。前の名前${formerNames.map((n) => `「${n}」`).join("")}の議案も入れています。`}
              />
            </p>
          )}
        </div>

        {byYear.length > 1 && (
          <nav
            aria-labelledby="ordinance-years"
            className="flex flex-col gap-2 rounded-2xl border border-mirai-panel bg-white p-4 print:hidden"
          >
            <h2 id="ordinance-years" className="text-base font-bold">
              <IconLabel icon={Pointer}>
                <Phrased text="年を押すと、その年へ進みます" />
              </IconLabel>
            </h2>
            {/* relative：読み上げ用の「件」（absolute）で、ページが横に動くのを防ぐ */}
            <div
              role="list"
              className="relative flex gap-1 overflow-x-auto large-font:max-[359px]:grid large-font:max-[359px]:grid-cols-4"
            >
              {years.map((year) => {
                const count =
                  byYear.find((y) => y.year === year)?.bills.length ?? 0;
                const bar = (
                  <YearBar year={year} count={count} max={max} short />
                );
                return (
                  <div
                    role="listitem"
                    key={year}
                    className="flex min-w-[1.6rem] flex-1"
                  >
                    {count > 0 ? (
                      <a
                        href={`#${yearId(year)}`}
                        className={`w-full rounded-lg pt-1 ${PRESS_CLASS}`}
                      >
                        {bar}
                      </a>
                    ) : (
                      <span className="w-full rounded-lg border border-dashed border-mirai-border pt-1">
                        {bar}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        )}

        <section aria-label="議案（新しい年から）" className="flex flex-col">
          {recent.map((group) => (
            <YearBills key={group.year} {...group} titles={titles} />
          ))}
          {old.length > 0 && (
            <div className="mt-4">
              <FoldCard
                id="ordinance-old"
                heading={`${withWesternYear(eraYear(old[0].year))}までの議案`}
                gist={`${old.reduce((sum, y) => sum + y.bills.length, 0)}件`}
              >
                {old.map((group) => (
                  <YearBills
                    key={group.year}
                    {...group}
                    titles={titles}
                    folded
                  />
                ))}
              </FoldCard>
            </div>
          )}
        </section>

        <JumpBackLink targetId={TITLE_ID}>この条例の上に戻る</JumpBackLink>
      </div>
    </PageBody>
  );
}

/** 1 つの年の議案。線でつないで並べる */
function YearBills({
  year,
  bills,
  titles,
  folded = false,
}: {
  year: number;
  bills: readonly OrdinanceChangeBill[];
  titles: ReadonlyMap<string, BillHeadline>;
  /** 折りたたみの中か（見出しを 1 段下げる） */
  folded?: boolean;
}) {
  const Heading = folded ? "h3" : "h2";
  return (
    <div className="flex flex-col">
      <Heading
        id={yearId(year)}
        tabIndex={-1}
        className="py-2 text-lg font-bold outline-hidden"
      >
        {withWesternYear(eraYear(year))}
      </Heading>
      <div
        role="list"
        className="ml-5 flex flex-col gap-4 border-l-2 border-mirai-mark pb-4 pl-7"
      >
        {bills.map((bill) => {
          const headline = titles.get(bill.id);
          if (!headline) return null;
          const Icon = ACTION_ICONS[bill.action];
          return (
            <div
              role="presentation"
              key={bill.id}
              className="relative flex flex-col gap-1"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 -left-[3.0625rem] flex size-10 items-center justify-center rounded-full border-2 border-mirai-mark bg-white"
              >
                <Icon className="size-5 text-primary-accent" />
              </span>
              <BillLinkRow
                bill={headline}
                withSummary
                meta={`${bill.action}・${bill.sessionName}・${bill.bill_number ?? ""}`}
                notes={[
                  ...(bill.together > 1
                    ? [`あわせて${bill.together}本の条例が変わる議案`]
                    : []),
                  ...(bill.newName
                    ? [`条例の名前を「${bill.newName}」に変えるもの`]
                    : []),
                  ...(isAlreadyDecided(bill.name)
                    ? ["市長が先に決めて、あとで市会に出したもの"]
                    : []),
                  // 否決・撤回になった議案は始まらない
                  ...(headline.status === "rejected"
                    ? []
                    : getBillStarts(bill.id).map(
                        (start) => `始まる日：${formatStartLine(start)}`
                      )),
                ]}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
