import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { billCardKey } from "@/features/bills/shared/utils/bill-card-key";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../shared/types";
import { excludeFeaturedBills } from "../../shared/utils/exclude-featured-bills";
import { PhrasedCompactBillCard } from "./phrased-compact-bill-card";

/** 開いてすぐの画面に収まるよう、少しだけ見せる（残りは下のボタンから） */
const VISIBLE_BILLS = 3;

interface CurrentSessionBillsSectionProps {
  sessionName: string;
  sessionSlug: string | null;
  bills: BillWithContent[];
  /** 注目の議案（注目セクションに出るので、ここでは出さない） */
  featuredBillIds: Set<string>;
}

/**
 * いちばん新しい定例会の議案（トップページの上のほう）
 *
 * 回の名前の横の「この回の日程」で市会の日程のページが開く（定例会がいつ開いて閉じるかが分かるように。
 * 横浜版だけ）。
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
    <section className="flex flex-col gap-3">
      <div className="flex flex-col">
        <h2 className="text-[1.375rem] font-bold text-black leading-[1.48]">
          いちばん新しい議案
        </h2>
        {/* 回の名前の中に Link を入れると、ふりがなが中身を書き換えて効かなくなるので、横に並べる */}
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="text-sm text-mirai-text-secondary">
            <Phrased
              text={`${withWesternYear(sessionName)}　全${bills.length}件`}
            />
          </p>
          <Link
            href={
              sessionSlug
                ? routes.scheduleOfSession(sessionSlug)
                : routes.schedule()
            }
            className="inline-flex min-h-11 items-center gap-0.5 whitespace-nowrap text-sm text-mirai-text-secondary underline underline-offset-2"
          >
            <span>この回の日程</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        </div>
      </div>

      <div role="list" className="flex flex-col gap-3">
        {visibleBills.map((bill) => (
          <div role="listitem" key={billCardKey(bill)}>
            <Link href={routes.billDetail(bill.id) as Route} className="block">
              {/* どれも小さいカードにする（1 件だけ大きくすると、その議案を推しているように見える） */}
              <PhrasedCompactBillCard bill={bill} />
            </Link>
          </div>
        ))}
      </div>

      {sessionSlug && bills.length > visibleBills.length && (
        <Button
          asChild
          className="h-auto min-h-13 w-full whitespace-normal text-base"
        >
          <Link href={routes.sessionBills(sessionSlug) as Route}>
            <span>この回の議案をすべて見る</span>
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </Button>
      )}
    </section>
  );
}
