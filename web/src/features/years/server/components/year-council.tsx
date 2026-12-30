import {
  Coins,
  Hammer,
  Landmark,
  type LucideIcon,
  MessageSquareQuote,
  Pointer,
  ScrollText,
  Tags,
} from "lucide-react";
import type { Route } from "next";
import type { ReactNode } from "react";
import { FoldGroup } from "@/components/fold-group";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { KEEP_FOLDS } from "@/components/keep-folds";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { ThemeLabelText } from "@/features/bills/client/components/theme-label-text";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { eraYear } from "@/features/bills/shared/utils/ward-years";
import { SessionRow } from "@/features/council-sessions/server/components/session-overview";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import {
  fiscalYearName,
  formatMan,
  formatOku,
} from "@/features/money/shared/utils/budget-view";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { crawlRel } from "@/lib/seo/crawl-rules";
import { describeGroups } from "../../shared/utils/year-view";
import {
  getYear,
  getYears,
  type YearItem,
  type YearSummary,
} from "../loaders/get-year";

const YEARS_ID = "years-pick";

/** 「1年の市会」のページの中身 */
export async function YearCouncil({ year }: { year: number | undefined }) {
  if (year === undefined) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">1年の市会</h1>
        <p>載せている議案は、まだありません。</p>
      </div>
    );
  }
  const [years, summary] = await Promise.all([getYears(), getYear(year)]);
  return (
    <YearCouncilView
      years={years}
      summary={summary}
      thisYear={Number(todayInJapan().slice(0, 4))}
    />
  );
}

export function YearCouncilView({
  years,
  summary,
  thisYear,
}: {
  years: readonly number[];
  summary: YearSummary;
  thisYear: number;
}) {
  const { year, themes, sessions } = summary;
  const name = eraYear(year);
  const note = [
    year === 2019 && "5月の定例会からの数です。",
    year === thisYear && "これまでに市会に出された分です。",
    summary.waiting > 0 &&
      `要約がまだの${summary.waiting}件は、入っていません。`,
  ]
    .filter(Boolean)
    .join("");
  const longTerm = summary.works.filter((w) => w.longTerm).length;
  const mostTheme = Math.max(1, ...themes.map((t) => t.count));
  const mostSession = Math.max(1, ...sessions.map((s) => s.count));
  return (
    // 年が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <PageBody
      key={year}
      end={
        <PageShare
          message={`${withWesternYear(name)}の市会のまとめ`}
          path={routes.years(year)}
        />
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">
            <Phrased text={`${withWesternYear(name)}の市会`} />
          </h1>
          <p className="leading-relaxed">
            <Phrased text="1年間に出された議案をまとめました。何が決まったかを、年ごとに振り返れます。" />
          </p>
        </div>

        <YearNav years={years} current={year} />

        <Numbers summary={summary} name={name} note={note} />

        <section
          aria-labelledby="year-sessions"
          className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
        >
          <h2 id="year-sessions" className="text-lg font-bold">
            <IconLabel icon={Landmark}>
              <Phrased text={`${sessions.length}回の市会と、議案の数`} />
            </IconLabel>
          </h2>
          <div role="list" className="flex flex-col gap-2">
            {sessions.map((session) => (
              <div
                role="listitem"
                key={session.slug}
                className="break-inside-avoid"
              >
                <SessionRow session={session} max={mostSession} />
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="year-themes"
          className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4"
        >
          <h2 id="year-themes" className="text-lg font-bold">
            <IconLabel icon={Tags}>何の議案が多かったか</IconLabel>
          </h2>
          <div role="list" className="grid gap-1.5 md:grid-cols-2">
            {themes.map(({ tag, count }) => (
              <div role="listitem" key={tag.id}>
                <Link
                  href={routes.searchByTag(tag.id, year) as Route}
                  rel={crawlRel(routes.searchByTag(tag.id, year))}
                  className={`flex min-h-12 flex-col justify-center gap-1 rounded-xl px-3 py-2 text-sm font-bold ${PRESS_CLASS}`}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <ThemeLabelText label={tag.label} />
                    <span className="ml-auto">{`${count}件`}</span>
                  </span>
                  <span aria-hidden="true" className="block h-3 w-full">
                    <span
                      className="block h-full rounded-r-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                      style={{ width: `${(count / mostTheme) * 100}%` }}
                    />
                  </span>
                </Link>
              </div>
            ))}
          </div>
          <p className="text-sm">
            <Phrased text="1つの議案に、テーマが2つ以上付いていることがあります。" />
          </p>
        </section>

        <FoldGroup>
          <BillGroups
            id="year-rules"
            icon={ScrollText}
            heading="条例をつくる・なくす議案"
            about="条例は、市のきまりです。一部だけを直す議案は、ここには入れていません。"
            groups={summary.rules}
            more={{
              href: routes.searchFiltered({ kind: "ordinance", year }),
              label: `${name}の条例の議案を全部見る`,
            }}
          />

          <BillGroups
            id="year-statements"
            icon={MessageSquareQuote}
            heading="意見書・決議の議案"
            about="可決されると、意見書は国などへ送られ、決議は市会としての考えになります。市の決まりやお金が、すぐに変わるものではありません。"
            groups={summary.statements}
            more={{
              href: routes.searchByKind("opinion"),
              label: "ほかの年の意見書・決議も見る",
            }}
          />

          {summary.works.length > 0 && (
            <Fold
              id="year-works"
              icon={Hammer}
              heading="工事などの契約"
              gist={[
                `${summary.works.length - longTerm}件・あわせて${formatOku(
                  summary.works.reduce(
                    (sum, w) => sum + (w.longTerm ? 0 : w.yen),
                    0
                  )
                )}`,
                longTerm > 0 && `ほかに、まとめてまかせる契約${longTerm}件`,
              ]
                .filter(Boolean)
                .join("。")}
            >
              <p className="px-1 text-sm leading-relaxed">
                <Phrased text="市会で決めた大きな工事などです。金額は決めたときのもので、何年かかけて払います。「まとめてまかせる」は、設計や工事、多くは運営までを頼む契約です。" />
              </p>
              <BillRows
                items={summary.works.map((w) => ({
                  id: w.id,
                  title: w.title,
                  note: `${formatMan(w.yen)}${w.longTerm ? "（まとめてまかせる契約）" : ""}`,
                }))}
              />
              <MoreLink href={routes.works()}>市の工事の一覧を見る</MoreLink>
            </Fold>
          )}

          {summary.budget !== null && (
            <Link
              href={routes.money(year) as Route}
              className={`flex items-center gap-3 rounded-2xl p-4 ${PRESS_CLASS}`}
            >
              <Coins
                className="size-7 shrink-0 text-primary-accent"
                aria-hidden
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-base font-bold">
                  <Phrased
                    text={`${fiscalYearName(year)}のはじめの予算は${formatOku(summary.budget)}`}
                  />
                </span>
                <span className="text-sm">
                  <Phrased text="基本的な仕事に使うお金（一般会計）の、4月から1年分です。何に使うかを図で見られます。" />
                </span>
              </span>
              <RowArrow />
            </Link>
          )}
        </FoldGroup>

        <JumpBackLink targetId={YEARS_ID}>ほかの年を見る</JumpBackLink>
      </div>
    </PageBody>
  );
}

function YearNav({
  years,
  current,
}: {
  years: readonly number[];
  current: number;
}) {
  return (
    <nav
      aria-labelledby={YEARS_ID}
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-4 print:hidden"
    >
      <h2
        id={YEARS_ID}
        tabIndex={-1}
        className="text-base font-bold outline-hidden"
      >
        <span className="inline-flex items-center gap-2">
          <Pointer
            className="size-5 shrink-0 text-primary-accent"
            aria-hidden
          />
          <span>年を選ぶ</span>
        </span>
      </h2>
      <div
        role="list"
        className="grid grid-cols-4 gap-2 md:grid-cols-8 big-text:grid-cols-2 large-font:max-[359px]:grid-cols-2"
      >
        {years.map((year) => (
          <div role="listitem" key={year} className="flex">
            <Link
              href={routes.years(year) as Route}
              aria-current={year === current ? "page" : undefined}
              {...KEEP_FOLDS}
              className={`flex min-h-12 w-full flex-col items-center justify-center rounded-xl px-1 py-1.5 text-sm leading-tight ${
                year === current ? PRESS_SELECTED_CLASS : PRESS_CLASS
              }`}
            >
              <span className="whitespace-nowrap font-bold">
                {eraYear(year)}
              </span>
              <span className="text-xs">{year}</span>
            </Link>
          </div>
        ))}
      </div>
    </nav>
  );
}

/** その年の数。請願と賛否が分かれた議案は、押すと一覧へ行く */
function Numbers({
  summary,
  name,
  note,
}: {
  summary: YearSummary;
  name: string;
  note: string;
}) {
  const { year, proposals, petitions, petitionResults, split } = summary;
  return (
    <section aria-labelledby="year-numbers" className="flex flex-col gap-3">
      <h2 id="year-numbers" className="text-lg font-bold">
        <Phrased text={`${name}の数`} />
      </h2>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="flex flex-col gap-1 rounded-2xl border border-mirai-panel bg-white p-4">
          <span className="text-sm font-bold">議案と報告</span>
          <span className="text-2xl font-bold">{`${proposals}件`}</span>
          <span className="text-sm">
            <Phrased text="市長や議員などが出したもの" />
          </span>
        </div>
        {petitions > 0 && (
          <NumberLink
            href={routes.searchFiltered({ kind: "petition", year })}
            label="請願（市民などからのお願い）"
            count={petitions}
            gist={petitionResults}
          />
        )}
        {split > 0 && (
          <NumberLink
            href={routes.searchFiltered({ result: "split", year })}
            label="賛否が分かれた議案"
            count={split}
            gist={
              year === 2020
                ? "記録のある9月からの、反対もあった採決"
                : "反対もあった採決（請願も入ります）"
            }
          />
        )}
      </div>
      {note && (
        <p className="text-sm">
          <Phrased text={note} />
        </p>
      )}
    </section>
  );
}

function NumberLink({
  href,
  label,
  count,
  gist,
}: {
  href: string;
  label: string;
  count: number;
  gist: string;
}) {
  return (
    <Link
      href={href as Route}
      rel={crawlRel(href)}
      className={`flex items-center gap-3 rounded-2xl p-4 ${PRESS_CLASS}`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm font-bold">
          <Phrased text={label} />
        </span>
        <span className="text-2xl font-bold">{`${count}件`}</span>
        <span className="text-sm">
          <Phrased text={gist} />
        </span>
      </span>
      <RowArrow />
    </Link>
  );
}

function Fold({
  id,
  icon,
  heading,
  gist,
  children,
}: {
  id: string;
  icon: LucideIcon;
  heading: string;
  /** 閉じたままでも読める一言 */
  gist: string;
  children: ReactNode;
}) {
  return (
    <details id={id} className="rounded-2xl border border-mirai-panel bg-white">
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={icon}>
            <Phrased text={heading} />
          </IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased text={gist} />
        </span>
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-4">{children}</div>
    </details>
  );
}

function BillGroups({
  id,
  icon,
  heading,
  about,
  groups,
  more,
}: {
  id: string;
  icon: LucideIcon;
  heading: string;
  about: string;
  groups: readonly { label: string; items: readonly YearItem[] }[];
  more?: { href: string; label: string };
}) {
  const shown = groups.filter((g) => g.items.length > 0);
  if (shown.length === 0) return null;
  return (
    <Fold id={id} icon={icon} heading={heading} gist={describeGroups(shown)}>
      <p className="px-1 text-sm leading-relaxed">
        <Phrased text={about} />
      </p>
      {shown.map(({ label, items }) => (
        <div key={label} className="flex flex-col gap-2">
          <h3 className="px-1 text-base font-bold">
            {`${label}（${items.length}件）`}
          </h3>
          <BillRows items={items} />
        </div>
      ))}
      {more && <MoreLink href={more.href}>{more.label}</MoreLink>}
    </Fold>
  );
}

function BillRows({ items }: { items: readonly YearItem[] }) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div role="list" className="flex flex-col gap-2">
      {items.map(({ id, title, note }) => (
        <div role="listitem" key={id}>
          <Link
            href={routes.billDetail(id)}
            className={`flex min-h-12 break-inside-avoid items-center gap-3 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-bold leading-snug">
                <Phrased text={title} />
              </span>
              {note && <span className="text-sm">{note}</span>}
            </span>
            <RowArrow />
          </Link>
        </div>
      ))}
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href as Route}
      rel={crawlRel(href)}
      className="flex min-h-11 items-center self-start px-1 text-base font-bold text-primary-accent underline underline-offset-4 print:hidden"
    >
      <span>
        <Phrased text={children} />
      </span>
    </Link>
  );
}
