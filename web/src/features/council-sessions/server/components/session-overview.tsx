import type { Route } from "next";
import { FoldGroup } from "@/components/fold-group";
import { FOLD_SUMMARY_GIST_CLASS, FoldMark } from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { PageBody } from "@/components/layouts/page-body";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { PageShare } from "@/features/bills/server/components/share/page-share";
import { getSummaryProgress } from "@/features/bills/server/loaders/get-summary-progress";
import { waitingSessionNote } from "@/features/bills/shared/utils/summary-progress";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { withWesternYear } from "../../shared/utils/group-sessions-by-year";
import type {
  SessionOverviewItem,
  SessionOverviewYear,
} from "../../shared/utils/session-overview";
import { formatSessionPeriod } from "../../shared/utils/session-period";
import { getSessionOverview } from "../loaders/get-session-overview";

/** 「これまでの定例会」のページの中身 */
export async function SessionOverview() {
  const [years, progress] = await Promise.all([
    getSessionOverview(),
    getSummaryProgress(),
  ]);
  return (
    <SessionOverviewView years={years} note={waitingSessionNote(progress)} />
  );
}

/** 各回の議案の数を棒で見せ、押すとその回の一覧へ行く。新しい年だけ開き、過去の年は畳む */
export function SessionOverviewView({
  years,
  note,
}: {
  years: SessionOverviewYear[];
  /** 要約がまだの議案がある回の断り書き（無ければ空） */
  note: string;
}) {
  const max = Math.max(
    1,
    ...years.flatMap((y) => y.sessions.map((s) => s.count))
  );
  const total = years.reduce((sum, y) => sum + y.total, 0);
  const times = years.reduce((sum, y) => sum + y.sessions.length, 0);
  return (
    <PageBody
      end={
        <PageShare message="これまでの定例会の議案" path={routes.sessions()} />
      }
    >
      <div className="flex flex-col gap-6">
        <FoldMemory />
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">これまでの定例会</h1>
          <p className="leading-relaxed">
            <Phrased
              text={`${times}回分の議案${total.toLocaleString()}件を載せています。棒の長さは議案の数です。押すと、その回の議案を見られます。${note}`}
            />
          </p>
        </div>
        <FoldGroup>
          {years.map((year, i) => (
            <details
              key={year.year}
              id={`sessions-${withWesternYear(year.year).match(/\d{4}/)?.[0] ?? i}`}
              open={i === 0}
              className="rounded-2xl border border-mirai-panel bg-white"
            >
              <summary className={FOLD_SUMMARY_GIST_CLASS}>
                <h2 className="text-lg font-bold">
                  {withWesternYear(year.year)}
                </h2>
                <span className="row-span-2">
                  <FoldMark />
                </span>
                <span className="text-sm text-mirai-text">
                  {`${year.sessions.length}回・${year.total.toLocaleString()}件`}
                </span>
              </summary>
              {/* 中の Link が働くように li にしない（ふりがなが li の中身を書き換える） */}
              <div role="list" className="flex flex-col gap-2 px-3 pb-2">
                {year.sessions.map((session) => (
                  <div
                    role="listitem"
                    key={session.slug}
                    className="break-inside-avoid"
                  >
                    <SessionRow session={session} max={max} />
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-1 px-3 pb-4">
                <Link
                  href={
                    routes.years(
                      Number(withWesternYear(year.year).match(/\d{4}/)?.[0])
                    ) as Route
                  }
                  className="flex min-h-11 items-center self-start px-1 text-base font-bold text-primary-accent underline underline-offset-4 print:hidden"
                >
                  <span>
                    <Phrased text={`${year.year}をまとめて見る`} />
                  </span>
                </Link>
                {year.year === "令和元年" && (
                  <p className="px-1 text-sm">
                    <Phrased text="令和元年は5月の定例会からの数です。" />
                  </p>
                )}
              </div>
            </details>
          ))}
        </FoldGroup>
      </div>
    </PageBody>
  );
}

export function SessionRow({
  session,
  max,
}: {
  session: SessionOverviewItem;
  max: number;
}) {
  return (
    <Link
      href={routes.sessionBills(session.slug) as Route}
      className={`flex flex-col gap-1.5 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-base font-bold">{session.label}</span>
        <span className="text-base font-bold tabular-nums">
          {session.count}件
        </span>
      </span>
      <span
        aria-hidden="true"
        className="block h-3 overflow-hidden rounded-full bg-white forced-colors:border"
      >
        <span
          className="block h-full rounded-full bg-mirai-mark [print-color-adjust:exact] forced-colors:bg-[ButtonText]"
          style={{ width: `${(session.count / max) * 100}%` }}
        />
      </span>
      <span className="text-sm font-medium">
        {formatSessionPeriod(session.startDate, session.endDate)}
      </span>
      {session.most && (
        <span className="text-sm font-medium">
          <Phrased text={`いちばん多いのは${session.most}`} />
        </span>
      )}
    </Link>
  );
}
