import { ArrowLeft, ArrowRight, type LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillStatusBadge } from "../../../client/components/bill-list/bill-status-badge";
import type { BillWithContent } from "../../../shared/types";
import { billCardKey } from "../../../shared/utils/bill-card-key";
import { billNoun } from "../../../shared/utils/bill-noun";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import { getCompactBillTitle } from "../../../shared/utils/compact-bill-title";
import type { NeighborBills } from "../../../shared/utils/neighbor-bills";

function NeighborLink({
  bill,
  label,
  icon: Icon,
}: {
  bill: BillWithContent;
  label: string;
  icon: LucideIcon;
}) {
  return (
    <Link
      href={routes.billDetail(bill.id) as Route}
      className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${PRESS_CLASS}`}
    >
      <span className="flex min-w-0 flex-col items-start gap-1">
        {/* 同じ題の議案が並ぶことがあるので、番号も出す */}
        <span className="text-sm">{`${label}（${bill.bill_number}）`}</span>
        <span className="font-bold">
          <Phrased text={getCompactBillTitle(bill)} />
        </span>
        <BillStatusBadge
          status={bill.status}
          resultLabel={getResultLabel(bill)}
        />
      </span>
      <Icon className="size-5 shrink-0 text-primary-accent" aria-hidden />
    </Link>
  );
}

/** 読み終えたあと、同じ定例会の前後の議案へ進めるようにする（並びは定例会の一覧と同じ） */
export function BillNeighbors({
  noun,
  sessionName,
  sessionSlug,
  neighbors: { previous, next, position, total },
}: {
  /** 見ているものの呼び方（請願なら「請願」） */
  noun: string;
  sessionName: string;
  sessionSlug: string | null;
  neighbors: NeighborBills<BillWithContent>;
}) {
  const name = withWesternYear(sessionName);
  return (
    <nav aria-labelledby="neighbors-heading" className="print:hidden">
      <h2 id="neighbors-heading" className="mb-2 text-[1.375rem] font-bold">
        続けて読む
      </h2>
      <p key={`${position}/${total}`} className="mb-4 text-sm text-mirai-text">
        <Phrased
          text={`この${noun}は、${name}の一覧の${total}件のうち、${position}番目です。`}
        />
      </p>
      <div className="flex flex-col gap-3">
        {next && (
          <NeighborLink
            // 「詳しく」で題が変わったら作り直す（ふりがなの付いた字を書き換えないように）
            key={billCardKey(next)}
            bill={next}
            label={`次の${billNoun(next.bill_number)}`}
            icon={ArrowRight}
          />
        )}
        {previous && (
          <NeighborLink
            key={billCardKey(previous)}
            bill={previous}
            label={`前の${billNoun(previous.bill_number)}`}
            icon={ArrowLeft}
          />
        )}
        {sessionSlug && (
          <Link
            href={routes.sessionBills(sessionSlug) as Route}
            className="flex min-h-12 items-center self-start text-base font-bold text-primary-accent underline underline-offset-4"
          >
            <Phrased text={`${name}の議案をすべて見る`} />
          </Link>
        )}
      </div>
    </nav>
  );
}
