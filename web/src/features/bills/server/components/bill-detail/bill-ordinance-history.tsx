import { History } from "lucide-react";
import type { Route } from "next";
import { FoldCard } from "@/components/fold-card";
import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import Link from "@/components/link";
import { TextLink } from "@/components/text-link";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { BillStatusBadge } from "../../../client/components/bill-list/bill-status-badge";
import { getResultLabel } from "../../../shared/utils/bill-result-label";
import type { OrdinanceHistoryItem } from "../../../shared/utils/ordinance-history";

export const ORDINANCE_HISTORY_ID = "ordinance-history";

interface BillOrdinanceHistoryProps {
  ordinances: string[];
  items: OrdinanceHistoryItem[];
  /** 要約の題（議案の id ごと）。正式な名前はどれも同じになるので、中身の分かる題を出す */
  titles: ReadonlyMap<string, string>;
}

/** 初めに出す件数（ほかは畳む） */
const SHOWN = 5;

function Item({ item, title }: { item: OrdinanceHistoryItem; title: string }) {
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
        <Phrased text={title} />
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
  titles,
}: BillOrdinanceHistoryProps) {
  // 「詳しく」で題が変わったら作り直す（ふりがなの付いた字を書き換えないように）
  const row = (item: OrdinanceHistoryItem) => {
    const title = titles.get(item.id) ?? item.name;
    return <Item key={`${item.id}-${title}`} item={item} title={title} />;
  };
  // 残りが 1 件だけなら、畳んでも短くならないので出しておく
  const shownCount = items.length === SHOWN + 1 ? items.length : SHOWN;
  const shown = items.slice(0, shownCount);
  const folded = items.slice(shownCount);
  return (
    <FoldCard
      id={ORDINANCE_HISTORY_ID}
      icon={History}
      heading="同じ条例のほかの議案"
      gist={`${ordinances.length > 1 ? "これらの条例" : "この条例"}を変えたり作ったりした${items.length}件`}
      level={3}
      size="lg"
    >
      <p className="text-sm text-mirai-text">
        <Phrased
          text={`${ordinances.map((o) => `「${o}」`).join("と")}の議案です（新しい定例会から）。`}
        />
      </p>
      <div role="list" className="flex flex-col gap-3">
        {shown.map(row)}
      </div>
      {folded.length > 0 && (
        <details>
          <summary className={FOLD_SUMMARY_CLASS}>
            <span>あと{folded.length}件の議案</span>
            <FoldMark />
          </summary>
          <div role="list" className="flex flex-col gap-3">
            {folded.map(row)}
          </div>
        </details>
      )}
      <div className="flex flex-col">
        {ordinances.map((name) => (
          <TextLink key={name} href={routes.ordinance(name)}>
            {`「${name}」の議案を年の順に見る`}
          </TextLink>
        ))}
      </div>
    </FoldCard>
  );
}
