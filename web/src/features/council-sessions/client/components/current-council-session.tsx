import { Container } from "@/components/layouts/container";
import type { CouncilSession } from "../../shared/types";
import {
  daysUntilEnd,
  formatSessionPeriodWithDots,
  todayInJapan,
} from "../../shared/utils/session-period";

type CurrentCouncilSessionProps = {
  session: CouncilSession | null;
};

/**
 * 今の市会の状況カード（本家の「本日は 国会会期中」のカードに合わせた形）。
 *
 * トップの大きな背景画像を外したので、このカードが最上部に来る。ヘッダーは
 * fixed で、スマホでは 2 行（ふりがな・詳しく）あるため、ここで上を空ける。
 * 会期は市会の日程のページから取り込む。最終日が分かれば本家と同じく「閉会まで◯日」を出す。
 * 下には横浜の港の景色の線画を薄く敷く（横浜版だけの飾り。本家には無い）。
 */
export function CurrentCouncilSession({ session }: CurrentCouncilSessionProps) {
  const inSession = session !== null;
  const left = session ? daysUntilEnd(session.end_date, todayInJapan()) : null;

  return (
    <Container className="pt-40 md:pt-5">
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
          <span
            className={`rounded-full px-3.5 py-1 text-base font-bold ${
              inSession
                ? "bg-mirai-gradient text-black"
                : "bg-mirai-surface-muted text-mirai-text-secondary"
            }`}
          >
            {inSession ? "市会の開会中" : "市会の閉会中"}
          </span>
        </div>
        {inSession && (
          <p className="text-base font-bold text-primary-accent">
            {session.name}
            <span className="ml-2 whitespace-nowrap text-sm text-mirai-text-secondary">
              {formatSessionPeriodWithDots(
                session.start_date,
                session.end_date
              )}
            </span>
          </p>
        )}
        {inSession && left !== null && left >= 0 && (
          <p className="text-sm font-bold text-black">
            {left === 0 ? "今日が最終日です" : `閉会まであと${left}日`}
          </p>
        )}
      </div>
    </Container>
  );
}
