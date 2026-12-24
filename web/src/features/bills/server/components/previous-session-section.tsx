import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FoldMark } from "@/components/fold-mark";
import { PRESS_CLASS } from "@/components/press-style";
import { billCardKey } from "@/features/bills/shared/utils/bill-card-key";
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
      <details className="rounded-2xl border border-mirai-panel bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <h2 className="text-lg font-bold text-black">
            <Phrased text={`前回 ${withWesternYear(session.name)}の議案`} />
            <span className="ml-2 whitespace-nowrap">{totalBillCount}件</span>
          </h2>
          <FoldMark />
        </summary>

        <div className="flex flex-col gap-3 px-4 pb-4">
          <div role="list" className="flex flex-col gap-3">
            {visibleBills.map((bill) => (
              <div role="listitem" key={billCardKey(bill)}>
                <Link
                  href={routes.billDetail(bill.id) as Route}
                  className="block"
                >
                  <PhrasedCompactBillCard bill={bill} />
                </Link>
              </div>
            ))}
          </div>
          <Link
            href={sessionBillsUrl as Route}
            className={`flex items-center justify-between rounded-2xl px-5 py-4 text-base font-bold ${PRESS_CLASS}`}
          >
            <span>{totalBillCount}件をすべて見る</span>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        </div>
      </details>
    </section>
  );
}
