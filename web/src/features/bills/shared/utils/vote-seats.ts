import type { BillVote, FactionVote } from "../types/bill-vote";
import { countVotes, negativeReportOf } from "./bill-vote-summary";

/** none は投票していない人（欠席など） */
export type SeatKind = "for" | "against" | "none";

export type SeatCount = { kind: SeatKind; label: string; count: number };

type Point = { x: number; y: number };

/** 印 1 つぶんの間隔（印の大きさは 7） */
const PITCH = 10;
/** 半円のいちばん内側の列の半径 */
const INNER = 34;
const ROWS = 5;
const ARC_PADDING = 6;
/** 会派ごとの印を 1 行に並べる数 */
const ROW_LENGTH = 17;

const notVoting = (f: FactionVote) => f.absent + f.excluded;

/** 図の下に書く人数。0 人の欄は出さない。委員会の報告への賛否なら、何への賛成かも書く */
export function seatCounts(vote: BillVote): SeatCount[] {
  const { yes, no } = countVotes(vote);
  const report = negativeReportOf(vote);
  const to = report ? `「${report}」に` : "";
  const none = vote.factions.reduce((sum, f) => sum + notVoting(f), 0);
  const counts: SeatCount[] = [
    { kind: "for", label: `${to}賛成`, count: yes },
    { kind: "against", label: `${to}反対`, count: no },
    { kind: "none", label: "投票していない（欠席など）", count: none },
  ];
  return counts.filter((c) => c.count > 0);
}

/** 会派ひとつの、1 人ずつの印（賛成・反対・投票していない の順） */
export const factionSeats = (f: FactionVote): SeatKind[] => [
  ...Array<SeatKind>(f.for).fill("for"),
  ...Array<SeatKind>(f.against).fill("against"),
  ...Array<SeatKind>(notVoting(f)).fill("none"),
];

/** 会派の人数。投票していない人がいれば、賛成・反対の人数と取り違えないように書く */
export function factionSizeLabel(f: FactionVote): string {
  const none = notVoting(f);
  const note = none > 0 ? `（うち投票していない${none}人）` : "";
  return `${factionSeats(f).length}人${note}`;
}

/** 半円に並べた席。左の端から右の端への順 */
export function arcPoints(total: number): Point[] {
  const radii = Array.from({ length: ROWS }, (_, i) => INNER + i * PITCH);
  const sum = radii.reduce((a, b) => a + b, 0);
  // 長い列ほど多く置く。端数は外の列から順に足して、合計を total に合わせる
  const sizes = radii.map((r) => Math.floor((total * r) / sum));
  let rest = total - sizes.reduce((a, b) => a + b, 0);
  for (let i = ROWS - 1; rest > 0; i = (i + ROWS - 1) % ROWS, rest--) {
    sizes[i]++;
  }
  return radii
    .flatMap((r, row) =>
      Array.from({ length: sizes[row] }, (_, i) => ({
        r,
        // 0 が左の端・1 が右の端
        at: sizes[row] === 1 ? 0.5 : i / (sizes[row] - 1),
      }))
    )
    .sort((a, b) => a.at - b.at || b.r - a.r)
    .map(({ r, at }) => ({
      x: round(-Math.cos(Math.PI * at) * r),
      y: round(-Math.sin(Math.PI * at) * r),
    }));
}

const round = (n: number) => Math.round(n * 10) / 10;

export type SeatDrawing = {
  viewBox: string;
  width: number;
  /** 印の数 */
  count: number;
  /** 印の場所（種類ごと）。1 つの線にまとめて HTML を小さくする */
  marks: Record<SeatKind, string>;
};

function toMarks(seats: readonly SeatKind[], points: readonly Point[]) {
  const marks: Record<SeatKind, string> = { for: "", against: "", none: "" };
  seats.forEach((kind, i) => {
    // 長さのほぼ無い線。線の端の形（丸・四角）が印になる
    marks[kind] += `M${points[i].x} ${points[i].y}h.01`;
  });
  return marks;
}

/** 採決に関わる全員を、左から 賛成・反対・投票していない の順に半円に並べる */
export function drawArc(vote: BillVote): SeatDrawing {
  const seats = seatCounts(vote).flatMap(({ kind, count }) =>
    Array<SeatKind>(count).fill(kind)
  );
  const outer = INNER + (ROWS - 1) * PITCH + ARC_PADDING;
  return {
    viewBox: `${-outer} ${-outer} ${outer * 2} ${outer + ARC_PADDING}`,
    width: outer * 2,
    count: seats.length,
    marks: toMarks(seats, arcPoints(seats.length)),
  };
}

/** 会派ひとつの人数を、左から並べる（多いときは折り返す） */
export function drawRow(faction: FactionVote): SeatDrawing {
  const seats = factionSeats(faction);
  const points = seats.map((_, i) => ({
    x: (i % ROW_LENGTH) * PITCH + PITCH / 2,
    y: Math.floor(i / ROW_LENGTH) * PITCH + PITCH / 2,
  }));
  const width = Math.min(seats.length, ROW_LENGTH) * PITCH;
  const height = Math.ceil(seats.length / ROW_LENGTH) * PITCH;
  return {
    viewBox: `0 0 ${width} ${height}`,
    width,
    count: seats.length,
    marks: toMarks(seats, points),
  };
}
