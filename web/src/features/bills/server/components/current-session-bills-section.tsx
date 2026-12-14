import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { BillCard } from "../../client/components/bill-list/bill-card";
import type { BillWithContent } from "../../shared/types";

const VISIBLE_BILLS = 5;

interface CurrentSessionBillsSectionProps {
  sessionName: string;
  sessionSlug: string | null;
  bills: BillWithContent[];
  /** 注目の議案（上の注目セクションに出るので、ここでは出さない） */
  featuredBillIds: Set<string>;
}

/**
 * 開会中の定例会の議案（タグがまだ無いときにトップページで代わりに出す）
 */
export function CurrentSessionBillsSection({
  sessionName,
  sessionSlug,
  bills: allBills,
  featuredBillIds,
}: CurrentSessionBillsSectionProps) {
  const bills = allBills.filter((bill) => !featuredBillIds.has(bill.id));
  if (bills.length === 0) {
    return null;
  }

  const visibleBills = bills.slice(0, VISIBLE_BILLS);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[22px] font-bold text-black leading-[1.48]">
          {sessionName}の議案
        </h2>
        <p className="text-xs text-mirai-text-secondary">
          全{bills.length}件のうち{visibleBills.length}件を表示しています
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {visibleBills.map((bill) => (
          <Link key={bill.id} href={routes.billDetail(bill.id) as Route}>
            <BillCard bill={bill} />
          </Link>
        ))}
      </div>

      {sessionSlug && bills.length > visibleBills.length && (
        <Link
          href={routes.sessionBills(sessionSlug) as Route}
          className="block"
        >
          <Card className="border border-black hover:bg-gray-50 transition-colors cursor-pointer">
            <CardContent className="flex items-center justify-between py-4 px-5">
              <span className="font-bold text-base text-black">
                {sessionName}の議案をすべて見る
              </span>
              <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
            </CardContent>
          </Card>
        </Link>
      )}
    </section>
  );
}
