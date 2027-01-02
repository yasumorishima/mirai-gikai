import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../shared/types";
import { excludeFeaturedBills } from "../../shared/utils/exclude-featured-bills";
import { BillRowList } from "./bill-row-list";

/** 開いてすぐの画面に収まるよう、少しだけ見せる（残りは下のボタンから） */
const VISIBLE_BILLS = 3;

interface CurrentSessionBillsSectionProps {
  sessionName: string;
  sessionSlug: string | null;
  bills: BillWithContent[];
  /** 議案の数の言葉（「全103件」など） */
  countText: string;
  /** 注目の議案（注目セクションに出るので、ここでは出さない） */
  featuredBillIds: Set<string>;
}

/**
 * いちばん新しい定例会の議案（トップページの上のほう）。
 * 日程への入口は、すぐ上の「いまの市会」の「日程」にある（同じ入口を続けて出さない）。
 */
export function CurrentSessionBillsSection({
  sessionName,
  sessionSlug,
  bills: allBills,
  countText,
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
        <p className="text-sm text-mirai-text-secondary">
          <Phrased text={`${withWesternYear(sessionName)}　${countText}`} />
        </p>
      </div>

      {/* どれも同じ大きさの行にする（1 件だけ大きくすると、その議案を推しているように見える） */}
      <BillRowList bills={visibleBills} />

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
