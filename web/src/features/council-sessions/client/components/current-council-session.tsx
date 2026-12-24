import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layouts/container";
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
  /** カードの上に出すもの（トップの、いろいろな言葉での案内と天気の帯） */
  above?: ReactNode;
};

/**
 * 今の市会の状況カード（本家の「本日は 国会会期中」のカードに合わせた形）。
 *
 * トップの大きな背景画像を外したので、このカードが最上部に来る。ヘッダーは
 * fixed で、スマホでは 2 行（ふりがな・詳しく）あるため、ここで上を空ける（トップでは、その下に言葉の案内と天気の帯が入る）。
 * 会期は市会の日程のページから取り込む。最終日が分かれば本家と同じく「閉会まで◯日」を出す。
 * 下には横浜の港の景色の線画を薄く敷く（横浜版だけの飾り。本家には無い）。
 * 「開会中／閉会中」は押すと市会の日程のページが開く（いつ開いて閉じるかが分かるように。横浜版だけ）。
 */
export function CurrentCouncilSession({
  session: recorded,
  scheduledSession,
  nextPlenary,
  hasSessionBills,
  above,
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
    <div className="pt-40 md:pt-5">
      {/* 天気の帯は、南高 OB 会のサイトと同じく画面の端から端まで出す */}
      {above}
      <Container>
        <div className="relative isolate flex min-h-28 flex-col gap-2 overflow-hidden rounded-2xl bg-mirai-light-gradient px-5 py-5 md:min-h-32">
          {/* biome-ignore lint/performance/noImgElement: 飾りの線画の SVG で、最適化の必要が無い */}
          <img
            src="/images/yokohama-skyline.svg"
            alt=""
            aria-hidden
            width={640}
            height={160}
            className="pointer-events-none absolute right-0 bottom-0 -z-10 w-72 opacity-20 dark:opacity-35 md:w-[30rem]"
          />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                inSession ? "bg-primary-accent" : "bg-mirai-border-muted"
              }`}
              aria-hidden
            />
            <span className="whitespace-nowrap text-xl font-bold">本日は</span>
            <Link
              href={routes.schedule()}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full py-1 pr-2.5 pl-3.5 border border-mirai-press-border text-base font-bold transition-colors big-text:flex-wrap ${
                inSession
                  ? "bg-mirai-gradient text-black"
                  : "bg-mirai-press text-mirai-text hover:bg-mirai-press-hover"
              }`}
            >
              <span className="whitespace-nowrap">
                {inSession ? "市会の開会中" : "市会の閉会中"}
              </span>
              <span className="whitespace-nowrap text-xs font-normal underline underline-offset-2">
                日程を見る
              </span>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </div>
          {inSession && (
            <p className="flex flex-wrap items-baseline gap-x-2 text-base font-bold text-primary-accent">
              <span>{withWesternYear(session.name)}</span>
              <span className="text-sm text-mirai-text-secondary">
                {formatSessionPeriod(session.start_date, session.end_date)}
              </span>
            </p>
          )}
          {inSession && left !== null && left >= 0 && (
            <p className="text-sm font-bold text-black">
              {left === 0 ? "今日が最終日です" : `閉会まであと${left}日`}
            </p>
          )}
          {nextPlenary && (
            <p className="text-sm font-bold text-black">
              {nextPlenary.daysLeft === 0 ? (
                "今日は本会議の日です"
              ) : (
                <>
                  <span className="inline-block">
                    {`次の本会議は${nextPlenary.dateLabel}`}
                  </span>
                  <span className="inline-block">
                    {`・あと${nextPlenary.daysLeft}日`}
                  </span>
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
      </Container>
    </div>
  );
}
