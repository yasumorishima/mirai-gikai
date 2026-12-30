import { Coins } from "lucide-react";
import type { Route } from "next";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type {
  AccountHistory,
  AccountLink,
} from "../../../shared/utils/account-history";

export const ACCOUNT_HISTORY_ID = "account-history-heading";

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
      <h3 className="mb-2 text-base font-bold">
        <Phrased text={heading} />
      </h3>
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
    <section aria-labelledby={ACCOUNT_HISTORY_ID}>
      <h2 id={ACCOUNT_HISTORY_ID} className="mb-2 text-[1.375rem] font-bold">
        <IconLabel icon={Coins}>同じ会計のほかの議案</IconLabel>
      </h2>
      <p className="mb-4 text-sm text-mirai-text">
        <Phrased
          text={`「${account}」の、ほかの予算や決算を見比べられます。`}
        />
      </p>
      <div className="flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-4">
        <Links heading={sameYearLabel} links={sameYear} />
        <Links heading={otherYearsLabel} links={otherYears} />
      </div>
    </section>
  );
}
