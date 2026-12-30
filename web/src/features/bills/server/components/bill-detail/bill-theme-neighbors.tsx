import { Shapes } from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import Link from "@/components/link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillStatusBadge } from "../../../client/components/bill-list/bill-status-badge";
import type { BillTag, BillWithContent } from "../../../shared/types";
import { billCardKey } from "../../../shared/utils/bill-card-key";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import { getCompactBillTitle } from "../../../shared/utils/compact-bill-title";
import { splitThemeLabel } from "../../../shared/utils/theme-label";

export const THEME_NEIGHBORS_ID = "theme-neighbors";

/** 同じテーマの、出された時期の近い議案 */
export function BillThemeNeighbors({
  theme,
  bills,
  sessionNameById,
}: {
  theme: BillTag;
  bills: BillWithContent[];
  sessionNameById: ReadonlyMap<string, string>;
}) {
  const label = splitThemeLabel(theme.label).text;
  return (
    <FoldCard
      id={THEME_NEIGHBORS_ID}
      icon={Shapes}
      heading="同じテーマの議案"
      gist={`「${label}」の、時期の近い${bills.length}件`}
      level={3}
      size="lg"
      className="print:hidden"
    >
      <div>
        {/* 中の Link が働くように li にしない（ふりがなが li の中身を書き換える） */}
        <div role="list" className="flex flex-col gap-3">
          {bills.map((bill) => (
            <div role="listitem" key={billCardKey(bill)}>
              <Link
                href={routes.billDetail(bill.id) as Route}
                className="flex flex-col gap-1 rounded-xl border border-mirai-press-border bg-white px-4 py-3 transition-colors hover:bg-mirai-press-hover"
              >
                <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="text-xs text-mirai-text-secondary">
                    {sessionNameById.get(bill.council_session_id ?? "") ?? ""}
                  </span>
                  <BillStatusBadge
                    status={bill.status}
                    resultLabel={getResultLabel(bill)}
                  />
                </span>
                <span className="font-bold">
                  <Phrased text={getCompactBillTitle(bill)} />
                </span>
              </Link>
            </div>
          ))}
        </div>
        <Link
          href={routes.searchByTag(theme.id) as Route}
          className="mt-1 inline-flex min-h-12 items-center text-base font-bold text-primary-accent underline underline-offset-4"
        >
          <Phrased text={`「${label}」の議案をすべて見る`} />
        </Link>
      </div>
    </FoldCard>
  );
}
