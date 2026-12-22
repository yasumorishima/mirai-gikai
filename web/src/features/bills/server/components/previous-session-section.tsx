import { ChevronDown, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { CouncilSession } from "@/features/council-sessions/shared/types";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../shared/types";
import { PhrasedCompactBillCard } from "./phrased-compact-bill-card";

interface PreviousSessionSectionProps {
  session: CouncilSession;
  bills: BillWithContent[];
  totalBillCount: number;
}

const VISIBLE_BILLS = 5;

/**
 * 前回の定例会の議案。過去の分なので畳んでおき、見たい人だけ開く
 */
export function PreviousSessionSection({
  session,
  bills,
  totalBillCount,
}: PreviousSessionSectionProps) {
  // slugがない場合はセクションを表示しない
  if (!session.slug || bills.length === 0) {
    return null;
  }

  const visibleBills = bills.slice(0, VISIBLE_BILLS);
  const sessionBillsUrl = routes.sessionBills(session.slug);

  return (
    <section>
      <details className="group rounded-2xl bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <h2 className="text-lg font-bold text-black">
            <Phrased text={`前回 ${withWesternYear(session.name)}の議案`} />
            <span className="ml-2 whitespace-nowrap">{totalBillCount}件</span>
          </h2>
          <ChevronDown
            className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>

        <div className="flex flex-col gap-3 px-4 pb-4">
          {visibleBills.map((bill) => (
            <Link key={bill.id} href={routes.billDetail(bill.id) as Route}>
              <PhrasedCompactBillCard bill={bill} />
            </Link>
          ))}
          <Link
            href={sessionBillsUrl as Route}
            className="flex items-center justify-between rounded-2xl border border-black px-5 py-4 text-base font-bold text-black hover:bg-gray-50"
          >
            <span>{totalBillCount}件をすべて見る</span>
            <ChevronRight className="h-5 w-5 text-gray-500" aria-hidden />
          </Link>
        </div>
      </details>
    </section>
  );
}
