import { FileText } from "lucide-react";
import Link from "next/link";
import { IconLabel } from "@/components/icon-label";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { BillWithContent } from "../../shared/types";
import { billCardKey } from "../../shared/utils/bill-card-key";
import { groupConsecutiveBySession } from "../../shared/utils/group-by-session";
import { PhrasedCompactBillCard } from "./phrased-compact-bill-card";

interface SearchResultListProps {
  bills: BillWithContent[];
  /** 説明の本文にだけ出てくる議案（bills の後ろに並んでいる） */
  bodyOnly?: { ids: ReadonlySet<string>; total: number; words: string[] };
  sessionNameById: ReadonlyMap<string, string>;
  /** 区で探したときに、カードに出す場所 */
  placeOf: (bill: BillWithContent) => string | undefined;
}

/** 探した結果の一覧（定例会ごとに見出しを付ける） */
export function SearchResultList({
  bills,
  bodyOnly,
  sessionNameById,
  placeOf,
}: SearchResultListProps) {
  const main = bills.filter((bill) => !bodyOnly?.ids.has(bill.id));
  const fromBody = bills.filter((bill) => bodyOnly?.ids.has(bill.id));
  const list = { sessionNameById, placeOf };

  return (
    <>
      <BillGroups bills={main} heading="h2" {...list} />
      {fromBody.length > 0 && (
        <section
          aria-labelledby="body-only-heading"
          className="flex flex-col gap-4 border-t border-mirai-border pt-5"
        >
          <div className="flex flex-col gap-1">
            <h2 id="body-only-heading" className="text-lg font-bold">
              <IconLabel icon={FileText}>
                <Phrased
                  text={`説明の本文にだけ出てくる議案 ${bodyOnly?.total.toLocaleString()}件`}
                />
              </IconLabel>
            </h2>
            <p className="text-sm text-mirai-text">
              {bodyOnly?.words.length === 1
                ? `題や短い説明には「${bodyOnly.words[0]}」が無い議案です。「${bodyOnly.words[0]}」が中心の話ではないこともあります。`
                : "題や短い説明だけでは言葉がそろわず、本文も合わせると見つかった議案です。その言葉が中心の話ではないこともあります。"}
            </p>
          </div>
          <BillGroups bills={fromBody} heading="h3" {...list} />
        </section>
      )}
    </>
  );
}

function BillGroups({
  bills,
  heading: Heading,
  sessionNameById,
  placeOf,
}: Pick<SearchResultListProps, "bills" | "sessionNameById" | "placeOf"> & {
  heading: "h2" | "h3";
}) {
  return groupConsecutiveBySession(bills).map((group) => (
    <section
      key={`${group.sessionId}-${group.bills[0].id}`}
      className="flex flex-col gap-2"
    >
      {group.sessionId && sessionNameById.has(group.sessionId) && (
        <Heading className="text-base font-bold text-mirai-text">
          {sessionNameById.get(group.sessionId)}
        </Heading>
      )}
      {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる（ページの読み直しになる） */}
      <div role="list" className="flex flex-col gap-3">
        {group.bills.map((bill) => (
          <div role="listitem" key={billCardKey(bill)}>
            <Link href={routes.billDetail(bill.id)}>
              <PhrasedCompactBillCard bill={bill} place={placeOf(bill)} />
            </Link>
          </div>
        ))}
      </div>
    </section>
  ));
}
