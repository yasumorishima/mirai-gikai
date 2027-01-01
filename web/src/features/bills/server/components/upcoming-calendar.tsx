import { CalendarDays } from "lucide-react";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import type {
  CalendarMonth,
  CalendarYear,
} from "../../shared/utils/upcoming-calendar";

/** 図の id（一覧の終わりから戻る先） */
export const UPCOMING_CALENDAR_ID = "upcoming-calendar";
/** 月の折りたたみの id（ます目から移る先） */
export const upcomingMonthId = (key: string) => `month-${key}`;

/** いつ何件始まるかの、年ごとの月のます目。押すとその月の折りたたみが開く（FoldMemory） */
export function UpcomingCalendar({ years }: { years: CalendarYear[] }) {
  const hasBeforeVote = years.some(
    (y) =>
      y.kind === "year" &&
      y.months.some((m) => m.marks.some((k) => k.beforeVote))
  );
  return (
    <section
      id={UPCOMING_CALENDAR_ID}
      tabIndex={-1}
      aria-labelledby="upcoming-calendar-heading"
      className="flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-4 outline-hidden"
    >
      <div className="flex flex-col gap-1">
        <h2 id="upcoming-calendar-heading" className="text-lg font-bold">
          <IconLabel icon={CalendarDays}>いつ始まるか</IconLabel>
        </h2>
        <p className="text-sm text-mirai-text">
          <Phrased text="印1つが、始まるもの1件です。1つの議案が何回かに分けて始まるときは、それぞれ数えます。月を押すと、下のその月が開きます。" />
        </p>
      </div>
      {years.map((year) =>
        year.kind === "empty" ? (
          <p key={year.label} className="text-sm text-mirai-text">
            <Phrased
              text={`${year.label}に始まるものは、今は載っていません。`}
            />
          </p>
        ) : (
          <div key={year.label} className="flex flex-col gap-2">
            <h3 className="text-base font-bold">
              {year.label}　{year.total}件
            </h3>
            <div
              role="list"
              className="grid grid-cols-4 gap-2 sm:grid-cols-6 big-text:grid-cols-3"
            >
              {year.months.map((month) => (
                <MonthCell key={month.key} month={month} />
              ))}
            </div>
          </div>
        )
      )}
      {hasBeforeVote && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mirai-text">
          <li className="flex items-center gap-1.5">
            <StartMark beforeVote={false} />
            <span>決まったもの</span>
          </li>
          <li className="flex items-center gap-1.5">
            <StartMark beforeVote />
            <span>採決の前（可決されたときの予定）</span>
          </li>
        </ul>
      )}
    </section>
  );
}

function MonthCell({ month }: { month: CalendarMonth }) {
  const count = month.marks.length;
  const beforeVote = month.marks.filter((m) => m.beforeVote).length;
  // 何も無い月は、間が空いていることを目で見せるためだけの枠（読み上げは飛ばす）
  if (count === 0) {
    return (
      <div
        aria-hidden="true"
        className="min-h-14 rounded-xl border border-dashed border-mirai-border px-2 py-1.5 text-sm text-muted-foreground"
      >
        <span>{month.month}月</span>
      </div>
    );
  }
  return (
    <div role="listitem" className="flex">
      <a
        href={`#${upcomingMonthId(month.key)}`}
        className={`flex min-h-14 w-full flex-col gap-1.5 rounded-xl px-2 py-1.5 ${PRESS_CLASS}`}
      >
        <span className="flex flex-wrap items-baseline justify-between gap-x-1">
          <span className="text-base font-bold">{month.month}月</span>
          <span className="text-sm">{count}件</span>
          {beforeVote > 0 && (
            <span className="sr-only">{`うち採決の前${beforeVote}件`}</span>
          )}
        </span>
        <span aria-hidden="true" className="flex flex-wrap gap-1">
          {month.marks.map((mark, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 同じ形の印を数だけ並べる
            <StartMark key={i} beforeVote={mark.beforeVote} />
          ))}
        </span>
      </a>
    </div>
  );
}

function StartMark({ beforeVote }: { beforeVote: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`size-3 shrink-0 rounded-full border-2 border-mirai-mark ${
        beforeVote ? "" : "bg-mirai-mark [print-color-adjust:exact]"
      }`}
    />
  );
}
