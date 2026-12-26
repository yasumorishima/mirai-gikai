import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { BillOrdinance } from "../../../shared/utils/ordinance-history";

export const BILL_ORDINANCES_ID = "bill-ordinances-heading";

/** 初めに出す件数（ほかは畳む） */
const SHOWN = 5;

/** いくつもの条例が変わる議案の、条例の一覧。押すと、その条例の議案を年の順に見られる */
export function BillOrdinances({
  ordinances,
}: {
  ordinances: readonly BillOrdinance[];
}) {
  // 残りが 1 件だけなら、畳んでも短くならないので出しておく
  const count = ordinances.length === SHOWN + 1 ? SHOWN + 1 : SHOWN;
  const folded = ordinances.slice(count);
  return (
    <section
      aria-labelledby={BILL_ORDINANCES_ID}
      className="flex flex-col gap-3"
    >
      <h2 id={BILL_ORDINANCES_ID} className="text-[1.375rem] font-bold">
        <Phrased text="この議案で変わる条例" />
      </h2>
      <p className="text-sm text-mirai-text">
        <Phrased
          text={`この議案1つで、${ordinances.length}本の条例が変わります（つくる・なくすものも数えます）。条例を押すと、これまでの議案を年の順に見られます。`}
        />
      </p>
      <Rows ordinances={ordinances.slice(0, count)} />
      {folded.length > 0 && (
        <details id="bill-ordinances-more">
          <summary className={FOLD_SUMMARY_CLASS}>
            <span>あと{folded.length}本の条例</span>
            <FoldMark />
          </summary>
          <Rows ordinances={folded} />
        </details>
      )}
    </section>
  );
}

function Rows({ ordinances }: { ordinances: readonly BillOrdinance[] }) {
  return (
    <div role="list" className="flex flex-col gap-2">
      {ordinances.map(({ name, nameNow, newName, action }) => (
        <div role="listitem" key={name} className="break-inside-avoid">
          <Link
            href={routes.ordinance(nameNow)}
            className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-bold leading-snug">
                <Phrased text={name} />
              </span>
              <span className="text-sm">
                <Phrased
                  text={
                    newName ? `${action}（新しい名前は「${newName}」）` : action
                  }
                />
              </span>
            </span>
            <ArrowRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        </div>
      ))}
    </div>
  );
}
