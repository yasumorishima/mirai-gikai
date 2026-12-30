import { Repeat } from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { RowArrow } from "@/components/row-arrow";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { formatDateJa } from "@/lib/utils/date";
import type { OtherTerm } from "../../shared/utils/manager-terms";

/** 指定管理者の議案のページに出す、同じ施設の前やあとの相手 */
export function OtherManagerTerms({ terms }: { terms: readonly OtherTerm[] }) {
  if (terms.length === 0) return null;
  return (
    <FoldCard
      id="other-terms"
      icon={Repeat}
      heading="同じ施設の、ほかの期間の議案"
      gist={`前やあとにまかせる相手・${terms.length}件`}
      level={3}
      size="lg"
    >
      <div role="list" className="flex flex-col gap-2">
        {terms.map((term) => (
          <div role="listitem" key={`${term.billId}-${term.facility}`}>
            <Link
              href={routes.billDetail(term.billId) as Route}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 ${PRESS_CLASS}`}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm">
                  <Phrased
                    text={`${term.from ? `${formatDateJa(term.from)}から` : ""}${formatDateJa(term.until)}まで`}
                  />
                </span>
                <span className="font-bold">
                  <Phrased text={term.manager} />
                </span>
                <span className="text-sm">
                  <Phrased text={term.facility} />
                </span>
              </span>
              <RowArrow />
            </Link>
          </div>
        ))}
      </div>
    </FoldCard>
  );
}
