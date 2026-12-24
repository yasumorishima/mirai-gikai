import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { JumpBackLink } from "@/components/jump-back-link";
import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { ThemeLabelText } from "../../client/components/theme-label-text";
import { buildUpcomingCalendar } from "../../shared/utils/upcoming-calendar";
import type { UpcomingChangeMonth } from "../../shared/utils/upcoming-changes";
import { getUpcomingChanges } from "../loaders/get-upcoming-changes";
import {
  UPCOMING_CALENDAR_ID,
  UpcomingCalendar,
  upcomingMonthId,
} from "./upcoming-calendar";

/** 「これから変わること」のページの中身 */
export async function UpcomingChanges() {
  return (
    <UpcomingChangesView
      months={await getUpcomingChanges()}
      today={todayInJapan()}
    />
  );
}

/** 上に月のます目の図、下に月ごとの一覧（始まる日の順） */
export function UpcomingChangesView({
  months,
  today,
}: {
  months: UpcomingChangeMonth[];
  today: string;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">これから変わること</h1>
        <p className="leading-relaxed">
          市会で決まったきまりなどが、いつから始まるかを、日付の順に並べています。
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          やさしい言葉の説明（要約）がある議案のうち、始まる日が分かるものだけを載せています。
        </p>
      </div>

      {months.length > 0 && (
        <UpcomingCalendar years={buildUpcomingCalendar(months, today)} />
      )}

      {months.length === 0 ? (
        <p className="rounded-2xl border border-mirai-panel bg-white p-4">
          今は、これから始まる予定の議案はありません。
        </p>
      ) : (
        months.map((month) => (
          <section
            key={month.key}
            aria-labelledby={upcomingMonthId(month.key)}
            className="flex flex-col gap-4"
          >
            <h2
              id={upcomingMonthId(month.key)}
              tabIndex={-1}
              className="text-lg font-bold"
            >
              {month.label}
            </h2>
            {month.days.map((day) => (
              <div key={day.date} className="flex flex-col gap-2">
                <h3 className="font-bold text-primary-accent">
                  {day.label}から
                </h3>
                {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる（ページの読み直しになる） */}
                <div role="list" className="flex flex-col gap-2">
                  {day.items.map((item) => (
                    // 題名は説明の詳しさで変わるので、切り替えたら光らせる。
                    // key に題名も入れて作り直す（ふりがなが付いた文字は React が書き換えられない）
                    <div
                      role="listitem"
                      key={`${item.billId}-${item.what ?? ""}-${item.title}`}
                      data-difficulty-content
                      className="relative flex items-center gap-3 rounded-2xl border border-mirai-press-border bg-white p-4 transition-colors hover:bg-mirai-press"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          href={routes.billDetail(item.billId) as Route}
                          // 押せる範囲をカード全体に広げる
                          className="block font-bold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-hidden focus-visible:after:outline-3 focus-visible:after:outline-solid focus-visible:after:outline-primary-accent"
                        >
                          <Phrased text={item.title} />
                        </Link>
                        {item.themes.length > 0 && (
                          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-mirai-text">
                            {item.themes.map((theme) => (
                              <ThemeLabelText key={theme} label={theme} />
                            ))}
                          </p>
                        )}
                        {item.what && (
                          <p className="mt-1 text-sm">
                            この日から始まるもの：{item.what}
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
          </section>
        ))
      )}
      {months.length > 1 && (
        <JumpBackLink targetId={UPCOMING_CALENDAR_ID}>
          月の図へ戻る
        </JumpBackLink>
      )}
    </div>
  );
}
