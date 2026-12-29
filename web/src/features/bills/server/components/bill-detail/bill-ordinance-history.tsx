import type { Route } from "next";
import Link from "next/link";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import { TextLink } from "@/components/text-link";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillStatusBadge } from "../../../client/components/bill-list/bill-status-badge";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import type { OrdinanceHistoryItem } from "../../../shared/utils/ordinance-history";

interface BillOrdinanceHistoryProps {
  ordinances: string[];
  items: OrdinanceHistoryItem[];
}

/** 初めに出す件数（ほかは畳む） */
const SHOWN = 2;

function Item({ item }: { item: OrdinanceHistoryItem }) {
  const where = [
    item.sessionName && withWesternYear(item.sessionName),
    item.bill_number,
  ]
    .filter(Boolean)
    .join("・");
  const body = (
    <>
      <span className="text-xs text-mirai-text-secondary">{where}</span>
      <span className="font-bold">
        <Phrased text={item.name} />
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <BillStatusBadge
          status={item.status}
          resultLabel={getResultLabel(item)}
        />
        {!item.published && (
          <span className="text-xs text-mirai-text-secondary">
            要約はまだありません
          </span>
        )}
      </span>
    </>
  );
  const box = "flex flex-col gap-1 rounded-xl border px-4 py-3";
  return (
    <div role="listitem">
      {item.published ? (
        <Link
          href={routes.billDetail(item.id) as Route}
          className={`${box} border-mirai-press-border bg-white transition-colors hover:bg-mirai-press-hover`}
        >
          {body}
        </Link>
      ) : (
        <div className={`${box} border-mirai-panel bg-white`}>{body}</div>
      )}
    </div>
  );
}

/**
 * 同じ条例を変えたり作ったりした、ほかの議案（新しい定例会から）。
 * 要約のまだ無い議案はページが無いので、名前と結果だけを出す。
 */
export function BillOrdinanceHistory({
  ordinances,
  items,
}: BillOrdinanceHistoryProps) {
  // 残りが 1 件だけなら、畳んでも短くならないので出しておく
  const shownCount = items.length === SHOWN + 1 ? items.length : SHOWN;
  const shown = items.slice(0, shownCount);
  const folded = items.slice(shownCount);
  return (
    <section aria-labelledby="ordinance-history-heading">
      <h2
        id="ordinance-history-heading"
        className="mb-2 text-[1.375rem] font-bold"
      >
        同じ条例のほかの議案
      </h2>
      <p className="mb-4 text-sm text-mirai-text">
        <Phrased
          text={`${ordinances.map((o) => `「${o}」`).join("と")}を変えたり作ったりした、ほかの議案です（新しい定例会から）。`}
        />
      </p>
      <div role="list" className="flex flex-col gap-3">
        {shown.map((item) => (
          <Item key={item.id} item={item} />
        ))}
      </div>
      {folded.length > 0 && (
        <details className="mt-3">
          <summary className={FOLD_SUMMARY_CLASS}>
            <span>あと{folded.length}件の議案</span>
            <FoldMark />
          </summary>
          <div role="list" className="flex flex-col gap-3">
            {folded.map((item) => (
              <Item key={item.id} item={item} />
            ))}
          </div>
        </details>
      )}
      <div className="mt-2 flex flex-col">
        {ordinances.map((name) => (
          <TextLink key={name} href={routes.ordinance(name)}>
            {`「${name}」の議案を年の順に見る`}
          </TextLink>
        ))}
      </div>
    </section>
  );
}
