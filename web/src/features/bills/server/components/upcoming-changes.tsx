import { ChevronRight, History } from "lucide-react";
import type { Route } from "next";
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
import { ROW_LIST_CLASS } from "@/components/row-list";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { ThemeLabelText } from "../../client/components/theme-label-text";
import { buildUpcomingCalendar } from "../../shared/utils/upcoming-calendar";
import {
  countChanges,
  describeMonth,
  type UpcomingChangeDay,
  type UpcomingChangeMonth,
} from "../../shared/utils/upcoming-changes";
import { getChanges } from "../loaders/get-changes";
import { PageShare } from "./share/page-share";
import {
  UPCOMING_CALENDAR_ID,
  UpcomingCalendar,
  upcomingMonthId,
} from "./upcoming-calendar";

/** 「これから変わること」のページの中身 */
export async function UpcomingChanges() {
  const { upcoming, recent } = await getChanges();
  return (
    <UpcomingChangesView
      months={upcoming}
      recent={recent}
      today={todayInJapan()}
    />
  );
}

/** 上に月のます目の図、下に月ごとの一覧（始まる日の順） */
export function UpcomingChangesView({
  months,
  recent,
  today,
}: {
  months: UpcomingChangeMonth[];
  recent: UpcomingChangeMonth[];
  today: string;
}) {
  return (
    <PageBody
      wide
      end={
        <PageShare
          message="これから変わること"
          path={routes.upcomingChanges()}
        />
      }
    >
      <div className="flex flex-col gap-8">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">これから変わること</h1>
          <p className="leading-relaxed">
            <Phrased text="市会で決まったことを、始まる日の順に並べています。" />
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            <Phrased text="始まる日が議案に書いてあるものだけを載せています。日を市があとで決めるもの（市営バスの運賃など）は、入っていません。" />
          </p>
        </div>

        {months.length > 0 && (
          <UpcomingCalendar years={buildUpcomingCalendar(months, today)} />
        )}

        {/* 下の一覧は長いので、その前に置く */}
        {recent.length > 0 && <RecentChanges months={recent} />}

        {months.length === 0 ? (
          <p className="rounded-2xl border border-mirai-panel bg-white p-4">
            今は、これから始まる予定の議案はありません。
          </p>
        ) : (
          <FoldGroup>
            {/* いちばん近い月だけ開いておく。ほかの月は、図の月を押しても開く */}
            {months.map((month, i) => (
              <details
                key={month.key}
                id={upcomingMonthId(month.key)}
                open={i === 0}
                className="rounded-2xl border border-mirai-panel bg-white"
              >
                <summary className={FOLD_SUMMARY_GIST_CLASS}>
                  <h2 className="text-lg font-bold">
                    <Phrased text={month.label} />
                  </h2>
                  <span className="row-span-2">
                    <FoldMark />
                  </span>
                  <span className="text-sm text-mirai-text">
                    <Phrased text={describeMonth(month)} />
                  </span>
                </summary>
                <div className="flex flex-col gap-4 px-3 pb-4">
                  <ChangeDays days={month.days} />
                </div>
              </details>
            ))}
          </FoldGroup>
        )}
        {months.length > 1 && (
          <JumpBackLink targetId={UPCOMING_CALENDAR_ID}>
            月の図へ戻る
          </JumpBackLink>
        )}
      </div>
    </PageBody>
  );
}

/** もう始まったもの（過ぎたことなので畳む。月ごとにも畳む） */
function RecentChanges({ months }: { months: UpcomingChangeMonth[] }) {
  const total = months.reduce((sum, m) => sum + countChanges(m), 0);
  return (
    <details
      id="recent-changes"
      className="rounded-2xl border border-mirai-panel bg-white"
    >
      <summary className={FOLD_SUMMARY_GIST_CLASS}>
        <h2 className="text-lg font-bold">
          <IconLabel icon={History}>
            <Phrased text="この1年に変わったこと" />
          </IconLabel>
        </h2>
        <span className="row-span-2">
          <FoldMark />
        </span>
        <span className="text-sm text-mirai-text">
          <Phrased text={`もう始まったもの${total}件`} />
        </span>
      </summary>
      <div className="px-4 pb-2">
        <p className="pb-3 text-sm text-mirai-text">
          <Phrased text="始まる日付が議案に書かれているものだけです。「公布の日から」のものなどは、入っていません。" />
        </p>
        {months.map((month) => (
          <details
            key={month.key}
            id={`recent-${month.key}`}
            className="break-inside-avoid border-t border-mirai-border"
          >
            <summary className={FOLD_SUMMARY_CLASS}>
              <h3 className="py-2">
                <Phrased text={month.label} />
                <span className="ml-3 whitespace-nowrap">
                  {countChanges(month)}件
                </span>
              </h3>
              <FoldMark />
            </summary>
            <div className="flex flex-col gap-4 pt-1 pb-4">
              <ChangeDays days={month.days} started />
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}

function ChangeDays({
  days,
  started = false,
}: {
  days: UpcomingChangeDay[];
  /** もう始まったもの */
  started?: boolean;
}) {
  const DayHeading = started ? "h4" : "h3";
  return (
    <>
      {days.map((day) => (
        <div key={day.date} className="flex flex-col gap-2">
          <DayHeading className="font-bold text-primary-accent">
            {day.label}から
          </DayHeading>
          {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる（ページの読み直しになる） */}
          <div role="list" className={ROW_LIST_CLASS}>
            {day.items.map((item) => (
              // 題名は説明の詳しさで変わるので、切り替えたら光らせる。
              // key に題名も入れて作り直す（ふりがなが付いた文字は React が書き換えられない）
              <div
                role="listitem"
                key={`${item.billId}-${item.what ?? ""}-${item.title}`}
                data-difficulty-content
                className="relative flex break-inside-avoid items-center gap-3 rounded-2xl border border-mirai-press-border bg-white p-4 transition-colors hover:bg-mirai-press-hover"
              >
                <div className="min-w-0 flex-1">
                  {/* 一部だけが始まる議案は、題だけ読むと全部が始まると思えるので、その部分を先に出す */}
                  {item.what && (
                    <p className="mb-1">
                      <span className="text-sm">
                        {started
                          ? "この日に始まったのは"
                          : "この日から始まるのは"}
                      </span>
                      <span className="block font-bold">
                        <Phrased text={item.what} />
                      </span>
                    </p>
                  )}
                  <Link
                    href={routes.billDetail(item.billId) as Route}
                    // 押せる範囲をカード全体に広げる
                    className={`block ${item.what ? "text-sm" : "font-bold"} after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-hidden focus-visible:after:outline-3 focus-visible:after:outline-solid focus-visible:after:outline-primary-accent`}
                  >
                    <Phrased
                      text={item.what ? `議案：${item.title}` : item.title}
                    />
                  </Link>
                  {item.themes.length > 0 && (
                    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-mirai-text">
                      {item.themes.map((theme) => (
                        <ThemeLabelText key={theme} label={theme} />
                      ))}
                    </p>
                  )}
                  {item.beforeVote && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      まだ採決の前です。可決されたときの予定です。
                    </p>
                  )}
                </div>
                <ChevronRight
                  className="size-5 shrink-0 text-primary-accent"
                  aria-hidden
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
