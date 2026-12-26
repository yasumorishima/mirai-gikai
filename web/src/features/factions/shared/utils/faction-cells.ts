import type { BillVote } from "@/features/bills/shared/types/bill-vote";
import {
  countVotes,
  shortFactionName,
} from "@/features/bills/shared/utils/bill-vote-summary";

/** o：決まった結果と違う側　p：一部の議員だけ違う側　s：同じ側　-：加わらなかった */
export type FactionCell = "o" | "p" | "s" | "-";

/**
 * 会派ごとに、採決 1 つを 1 文字にして並べる（渡した採決の順。どの会派も同じ位置が同じ採決）。
 * 人数の少ない側を「決まった結果と違う側」とする理由は buildFactionSides と同じ
 */
export function buildFactionCells(
  votes: readonly BillVote[]
): Map<string, string> {
  const cells = new Map<string, FactionCell[]>();
  votes.forEach((vote, i) => {
    const { yes, no } = countVotes(vote);
    const other = no <= yes ? "against" : "for";
    const sums = new Map<string, { other: number; all: number }>();
    for (const f of vote.factions) {
      const name = shortFactionName(f.name);
      const sum = sums.get(name) ?? { other: 0, all: 0 };
      sums.set(name, {
        other: sum.other + f[other],
        all: sum.all + f.for + f.against,
      });
    }
    for (const [name, sum] of sums) {
      const row = cells.get(name) ?? votes.map((): FactionCell => "-");
      cells.set(name, row);
      if (sum.all === 0) continue;
      row[i] = sum.other === 0 ? "s" : sum.other === sum.all ? "o" : "p";
    }
  });
  return new Map([...cells].map(([name, row]) => [name, row.join("")]));
}

/** 印 1 つの大きさと、次の印までの間 */
const SIZE = 11;
const STEP = 14;

/** 印の並びを、線の形（path の d）にする。塗る形（fill）と、枠だけの形（line） */
export function cellPaths(
  cells: string,
  /** 1 段に並べる数 */
  columns: number
): { fill: string; line: string; width: number; height: number } {
  let fill = "";
  let line = "";
  [...cells].forEach((cell, i) => {
    const x = (i % columns) * STEP + 1;
    const y = Math.floor(i / columns) * STEP + 1;
    const box = `M${x} ${y}h${SIZE}v${SIZE}h-${SIZE}z`;
    if (cell === "-") {
      // 加わらなかった採決は、小さな点
      fill += `M${x + 4} ${y + 4}h3v3h-3z`;
      return;
    }
    line += box;
    if (cell === "o") fill += box;
    if (cell === "p") fill += `M${x} ${y}v${SIZE}h${SIZE}z`;
  });
  return {
    fill,
    line,
    width: Math.min(cells.length, columns) * STEP,
    height: Math.ceil(cells.length / columns) * STEP,
  };
}
