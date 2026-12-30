import "server-only";
import { Phrased } from "@/lib/phrase/phrased";
import type { BillVote, FactionVote } from "../../../shared/types/bill-vote";
import {
  drawArc,
  drawRow,
  factionSizeLabel,
  type SeatDrawing,
  type SeatKind,
  seatCounts,
} from "../../../shared/utils/vote-seats";

/** 印（丸は賛成・四角は反対・輪は投票していない）。色が見分けにくくても形で分かる */
function SeatMarks({ marks }: { marks: SeatDrawing["marks"] }) {
  return (
    <>
      {marks.for && (
        <path
          d={marks.for}
          className="stroke-vote-for"
          strokeWidth={7.5}
          strokeLinecap="round"
        />
      )}
      {marks.against && (
        <path
          d={marks.against}
          className="stroke-vote-against"
          strokeWidth={6.5}
          strokeLinecap="square"
        />
      )}
      {marks.none && (
        <>
          <path
            d={marks.none}
            className="stroke-mirai-text-muted"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <path
            d={marks.none}
            className="stroke-white"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        </>
      )}
    </>
  );
}

function LegendMark({ kind }: { kind: SeatKind }) {
  const marks = { for: "", against: "", none: "", [kind]: "M5 5h.01" };
  return (
    <svg viewBox="0 0 10 10" className="size-4 shrink-0" aria-hidden="true">
      <SeatMarks marks={marks} />
    </svg>
  );
}

/** 賛成・反対の人数を、1 人 1 つの印で半円に並べた図。人数は下に文字でも出す */
export function VoteArc({ vote }: { vote: BillVote }) {
  const { viewBox, marks } = drawArc(vote);
  return (
    <figure className="mt-4 break-inside-avoid">
      <svg
        viewBox={viewBox}
        className="mx-auto w-full max-w-80"
        aria-hidden="true"
      >
        <SeatMarks marks={marks} />
      </svg>
      <figcaption>
        <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-base font-bold">
          {seatCounts(vote).map(({ kind, label, count }) => (
            <li key={kind} className="flex items-center gap-1.5">
              <LegendMark kind={kind} />
              <span>
                <Phrased text={`${label} ${count}人`} />
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-balance text-center text-sm text-mirai-text-secondary">
          <Phrased text="印1つが議員1人です。採決に加わらない議長は入っていません。議場の席の並びとはちがいます。" />
        </p>
      </figcaption>
    </figure>
  );
}

/** 会派の人数と賛否を、1 人 1 つの印で並べる（1 人だけの会派は出さない）。賛否は文字でも出ている */
export function FactionSeats({ faction }: { faction: FactionVote }) {
  const { viewBox, width, marks, count } = drawRow(faction);
  if (count < 2) return null;
  return (
    <span className="flex basis-full flex-wrap items-center gap-x-2">
      <svg
        viewBox={viewBox}
        style={{ width: `${width / 14}rem` }}
        className="max-w-full"
        aria-hidden="true"
      >
        <SeatMarks marks={marks} />
      </svg>
      <span className="min-w-0 text-mirai-text-secondary">
        {factionSizeLabel(faction)}
      </span>
    </span>
  );
}
