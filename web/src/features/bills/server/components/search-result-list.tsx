import { FileText } from "lucide-react";
import type { ReactNode } from "react";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { ShowMoreResults } from "../../client/components/show-more-results";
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

/**
 * 探した結果の一覧（定例会ごとに見出しを付ける）。
 * 長いときは初めの firstCount 件だけ見せ、残りと after は「続きを見る」で出す
 */
export function SearchResultList({
  bills,
  firstCount = bills.length,
  moreLabel = "続きを見る",
  after,
  ...list
}: SearchResultListProps & {
  firstCount?: number;
  moreLabel?: string;
  /** 一覧の終わりに出すもの（次のページへのボタン） */
  after?: ReactNode;
}) {
  const rest = bills.slice(firstCount);
  return (
    <>
      <ResultPart bills={bills.slice(0, firstCount)} {...list} />
      {rest.length > 0 ? (
        <ShowMoreResults label={moreLabel}>
          <ResultPart bills={rest} previous={bills[firstCount - 1]} {...list} />
          {after}
        </ShowMoreResults>
      ) : (
        after
      )}
    </>
  );
}

function ResultPart({
  bills,
  previous,
  bodyOnly,
  sessionNameById,
  placeOf,
}: SearchResultListProps & {
  /** すぐ前に出した議案。続きの初めで、同じ見出しをもう一度出さないため */
  previous?: BillWithContent;
}) {
  const isBody = (bill?: BillWithContent) =>
    bill !== undefined && bodyOnly?.ids.has(bill.id) === true;
  const main = bills.filter((bill) => !isBody(bill));
  const fromBody = bills.filter(isBody);
  const list = { sessionNameById, placeOf };

  if (isBody(previous)) {
    return (
      <BillGroups bills={fromBody} previous={previous} heading="h3" {...list} />
    );
  }
  return (
    <>
      <BillGroups bills={main} previous={previous} heading="h2" {...list} />
      {fromBody.length > 0 && (
        <section
          aria-labelledby="body-only-heading"
          className="flex flex-col gap-4 border-t border-mirai-border pt-5"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="body-only-heading"
              tabIndex={-1}
              className="text-lg font-bold outline-hidden"
            >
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
  previous,
  heading: Heading,
  sessionNameById,
  placeOf,
}: Pick<SearchResultListProps, "bills" | "sessionNameById" | "placeOf"> & {
  previous?: BillWithContent;
  heading: "h2" | "h3";
}) {
  return groupConsecutiveBySession(bills).map((group, i) => (
    <section
      key={`${group.sessionId}-${group.bills[0].id}`}
      className="flex flex-col gap-2"
    >
      {group.sessionId &&
        sessionNameById.has(group.sessionId) &&
        !(i === 0 && previous?.council_session_id === group.sessionId) && (
          <Heading className="text-base font-bold text-mirai-text">
            {sessionNameById.get(group.sessionId)}
          </Heading>
        )}
      {/* <li> だと、ふりがなが中身を書き換えて Link が効かなくなる（ページの読み直しになる） */}
      <div
        role="list"
        className="flex flex-col gap-3 wide:grid wide:grid-cols-2"
      >
        {group.bills.map((bill) => (
          <div role="listitem" key={billCardKey(bill)}>
            <Link href={routes.billDetail(bill.id)}>
              <PhrasedCompactBillCard
                bill={bill}
                place={placeOf(bill)}
                className="h-full"
              />
            </Link>
          </div>
        ))}
      </div>
    </section>
  ));
}
