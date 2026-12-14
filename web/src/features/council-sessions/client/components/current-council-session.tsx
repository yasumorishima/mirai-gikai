import { Container } from "@/components/layouts/container";
import { formatDateWithDots } from "@/lib/utils/date";
import type { CouncilSession } from "../../shared/types";

type CurrentCouncilSessionProps = {
  session: CouncilSession | null;
};

/**
 * 今の市会の状況カード（本家の「本日は 国会会期中」のカードに合わせた形）。
 *
 * トップの大きな背景画像を外したので、このカードが最上部に来る。ヘッダーは
 * fixed で、スマホでは 2 行（ふりがな・詳しく）あるため、ここで上を空ける。
 * 横浜のデータには閉会予定日が無いので、本家の「閉会まで◯日」は出さない。
 */
export function CurrentCouncilSession({ session }: CurrentCouncilSessionProps) {
  const inSession = session !== null;

  return (
    <Container className="pt-40 md:pt-5">
      <div className="flex flex-col gap-2 rounded-2xl bg-mirai-light-gradient px-5 py-5">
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
              {formatDateWithDots(session.start_date)}から
            </span>
          </p>
        )}
      </div>
    </Container>
  );
}
