import { Coins } from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type {
  AccountHistory,
  AccountLink,
} from "../../../shared/utils/account-history";

export const ACCOUNT_HISTORY_ID = "account-history";

function Links({
  heading,
  links,
}: {
  heading: string;
  links: readonly AccountLink[];
}) {
  if (links.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 text-base font-bold">
        <Phrased text={heading} />
      </h4>
      <div role="list" className="flex flex-wrap gap-2">
        {links.map(({ id, label }) => (
          <div role="listitem" key={id}>
            <Link
              href={routes.billDetail(id) as Route}
              className={`flex min-h-11 items-center rounded-xl px-4 py-2 font-bold ${PRESS_CLASS}`}
            >
              <span>{label}</span>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 同じ会計の、ほかの予算・補正予算・決算へ進むボタン */
export function BillAccountHistory({
  account,
  sameYear,
  otherYears,
  sameYearLabel,
  otherYearsLabel,
}: AccountHistory) {
  return (
    <FoldCard
      id={ACCOUNT_HISTORY_ID}
      icon={Coins}
      heading="同じ会計のほかの議案"
      gist={`「${account}」の、ほかの予算や決算`}
      level={3}
      size="lg"
    >
      <Links heading={sameYearLabel} links={sameYear} />
      <Links heading={otherYearsLabel} links={otherYears} />
    </FoldCard>
  );
}
