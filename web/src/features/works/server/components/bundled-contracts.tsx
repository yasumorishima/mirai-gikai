import { FilePenLine } from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { type Contract, workTitle } from "../../shared/utils/works-view";

/**
 * いくつもの契約の変更をまとめた報告のページから、もとの契約の議案へ行く。
 * 令和より前に決めた契約は、もとの議案がこのサイトに無いので並ばない
 */
export function BundledContracts({
  contracts,
}: {
  contracts: readonly Contract[];
}) {
  return (
    <FoldCard
      id="bundled-contracts"
      icon={FilePenLine}
      heading="もとの議案が見られる契約"
      gist={`${contracts.length}件の契約の議案へ`}
      level={3}
      size="lg"
    >
      <div role="list" className="flex flex-col gap-2">
        {contracts.map((contract) => (
          <div role="listitem" key={contract.billId}>
            <Link
              href={routes.billDetail(contract.billId) as Route}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 ${PRESS_CLASS}`}
            >
              <span className="min-w-0 flex-1 font-bold">
                <Phrased text={workTitle(contract.title)} />
              </span>
              <RowArrow />
            </Link>
          </div>
        ))}
      </div>
    </FoldCard>
  );
}
