import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Card, CardContent } from "@/components/ui/card";
import { billCardKey } from "@/features/bills/shared/utils/bill-card-key";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../shared/types";
import { excludeFeaturedBills } from "../../shared/utils/exclude-featured-bills";
import { PhrasedCompactBillCard } from "./phrased-compact-bill-card";

const VISIBLE_BILLS = 5;

/** トップの上の「最新の議案を見る」から飛んでくる先 */
export const CURRENT_SESSION_BILLS_ID = "current-session-bills";

interface CurrentSessionBillsSectionProps {
  sessionName: string;
  sessionSlug: string | null;
  bills: BillWithContent[];
  /** 注目の議案（上の注目セクションに出るので、ここでは出さない） */
  featuredBillIds: Set<string>;
}

/**
 * 開会中の定例会の議案（トップページ）
 *
 * 見出しの横の「日程を見る」で市会の日程のページが開く（定例会がいつ開いて閉じるかが分かるように。
 * 上の「開会中／閉会中」と同じ。横浜版だけ）。
 * 見出しはページの上のリンクの飛び先（tabIndex=-1 で、読み上げの位置もここへ移る。
 * 上の帯は fixed なので、その分だけ下げて止める）。
 */
export function CurrentSessionBillsSection({
  sessionName,
  sessionSlug,
  bills: allBills,
  featuredBillIds,
}: CurrentSessionBillsSectionProps) {
  const bills = excludeFeaturedBills(allBills, featuredBillIds);
  if (bills.length === 0) {
    return null;
  }

  const visibleBills = bills.slice(0, VISIBLE_BILLS);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        {/* 見出しの中に Link を入れると、ふりがなが中身を書き換えて効かなくなるので、横に並べる */}
        <div className="flex flex-wrap items-center gap-x-2">
          <h2
            id={CURRENT_SESSION_BILLS_ID}
            tabIndex={-1}
            className="text-[1.375rem] font-bold text-black leading-[1.48]"
          >
            <Phrased text={`${withWesternYear(sessionName)}の議案`} />
          </h2>
          <Link
            href={
              sessionSlug
                ? routes.scheduleOfSession(sessionSlug)
                : routes.schedule()
            }
            className="inline-flex min-h-11 items-center gap-0.5 whitespace-nowrap text-sm text-mirai-text-secondary underline underline-offset-2"
          >
            <span>日程を見る</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        </div>
        <p className="text-xs text-mirai-text-secondary">
          全{bills.length}件のうち{visibleBills.length}件を表示しています
        </p>
      </div>

      <div role="list" className="flex flex-col gap-4">
        {visibleBills.map((bill) => (
          <div role="listitem" key={billCardKey(bill)}>
            <Link href={routes.billDetail(bill.id) as Route} className="block">
              {/* 5 件とも小さいカードにする（大きいとスマホで 3 画面ぶんになり、
                  1 件だけ大きくすると、その議案を推しているように見える） */}
              <PhrasedCompactBillCard bill={bill} />
            </Link>
          </div>
        ))}
      </div>

      {sessionSlug && bills.length > visibleBills.length && (
        <Link
          href={routes.sessionBills(sessionSlug) as Route}
          className="block"
        >
          <Card className={`${PRESS_CLASS} cursor-pointer`}>
            <CardContent className="flex items-center justify-between py-4 px-5">
              <span className="font-bold text-base text-black">
                <Phrased
                  text={`${withWesternYear(sessionName)}の議案をすべて見る`}
                />
              </span>
              <ChevronRight className="h-5 w-5 text-primary-accent flex-shrink-0" />
            </CardContent>
          </Card>
        </Link>
      )}
    </section>
  );
}
