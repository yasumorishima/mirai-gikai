import { ChevronRight } from "lucide-react";
import { KeyMark } from "@/components/key-mark";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { routes } from "@/lib/routes";
import type { CouncilSession } from "../../shared/types";
import type {
  NextPlenary,
  ScheduleSessionView,
} from "../../shared/utils/council-schedule";
import {
  daysUntilEnd,
  formatSessionPeriod,
  todayInJapan,
} from "../../shared/utils/session-period";

type CurrentCouncilSessionProps = {
  session: CouncilSession | null;
  /**
   * 市の予定で開会中の回。会期（session）は議案のページから取り込むので、
   * 初日に議案がまだ載っていないと無い。そのときに「閉会中」と出さないために使う
   */
  scheduledSession: ScheduleSessionView | null;
  /** いちばん近い本会議の日（まだ載っていなければ null） */
  nextPlenary: NextPlenary | null;
  /** 開会中の回の議案を、このサイトに 1 件でも載せているか */
  hasSessionBills: boolean;
};

/**
 * 今の市会の状況（トップの大見出しのすぐ下）。
 *
 * 議案がすぐ見えるように、閉会中は 1〜2 行だけにする。
 * 会期は市会の日程のページから取り込む。最終日が分かれば本家と同じく「閉会まで◯日」を出す。
 * 日付の大事な所を黄の印で目立たせる。
 * 1 列で幅のある画面では、横浜の港の景色の線画を薄く敷く（横浜版だけの飾り。スマホの幅と、
 * 大見出しの横に並ぶ広い画面では、字と重なるので出さない）。
 * 右の「日程」で市会の日程のページが開く（いつ開いて閉じるかが分かるように。横浜版だけ）。
 */
export function CurrentCouncilSession({
  session: recorded,
  scheduledSession,
  nextPlenary,
  hasSessionBills,
}: CurrentCouncilSessionProps) {
  const session =
    recorded ??
    (scheduledSession && {
      name: scheduledSession.name,
      start_date: scheduledSession.start,
      end_date: scheduledSession.periodUnknown ? null : scheduledSession.end,
    });
  const inSession = session !== null;
  const left = session ? daysUntilEnd(session.end_date, todayInJapan()) : null;

  return (
    <div className="relative isolate flex items-center gap-3 overflow-hidden border-mirai-border md:border-y md:py-2.5 wide:border-y-0 wide:py-0 big-text:flex-wrap">
      {/* biome-ignore lint/performance/noImgElement: 飾りの線画の SVG で、最適化の必要が無い */}
      <img
        src="/images/yokohama-skyline.svg"
        alt=""
        aria-hidden
        width={640}
        height={160}
        className="pointer-events-none absolute right-24 bottom-0 -z-10 hidden w-64 opacity-20 md:block dark:opacity-35 wide:hidden"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 big-text:basis-40">
        <p className="flex items-center gap-2 text-base font-bold leading-snug">
          <span
            className={`size-2 shrink-0 rounded-full ${
              inSession ? "bg-primary-accent" : "bg-mirai-border-muted"
            }`}
            aria-hidden
          />
          <span>
            {inSession
              ? "いまは市会の開会中です。"
              : "いまは市会の閉会中です。"}
          </span>
        </p>
        {inSession && (
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold text-primary-accent">
            <span>{withWesternYear(session.name)}</span>
            <span className="text-mirai-text-secondary">
              {formatSessionPeriod(session.start_date, session.end_date)}
            </span>
          </p>
        )}
        {inSession && left !== null && left >= 0 && (
          <p className="flex flex-wrap items-center gap-x-1.5 text-sm font-bold text-black">
            <span>{left === 0 ? "今日が" : "閉会まで"}</span>{" "}
            <KeyMark>{left === 0 ? "最終日です" : `あと${left}日`}</KeyMark>
          </p>
        )}
        {nextPlenary && (
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-bold text-black">
            {nextPlenary.daysLeft === 0 ? (
              <KeyMark>今日は本会議の日です</KeyMark>
            ) : (
              <>
                <span>{`次の本会議は${nextPlenary.dateLabel}`}</span>{" "}
                <KeyMark>{`あと${nextPlenary.daysLeft}日`}</KeyMark>
              </>
            )}
          </p>
        )}
        {inSession && !hasSessionBills && (
          <p className="text-sm text-black">
            この回の議案は、まだ載せていません。やさしい言葉の説明ができたものから順に載せます。
          </p>
        )}
      </div>
      <Link
        href={routes.schedule()}
        className={`inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-full py-1 pr-2.5 pl-3.5 text-sm font-bold print:hidden ${PRESS_CLASS}`}
      >
        <span>日程</span>
        <ChevronRight className="size-4 shrink-0" aria-hidden />
      </Link>
    </div>
  );
}
