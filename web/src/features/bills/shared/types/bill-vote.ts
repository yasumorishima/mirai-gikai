// 会派ごとの賛否（市の「議案に対する会派別態度一覧」の PDF から取り込んだ事実）。
// 作り方は packages/yokohama-data/src/bill-votes.ts
export type FactionVote = {
  abbr: string;
  name: string;
  for: number;
  against: number;
  absent: number;
  excluded: number;
};

export type BillVote = {
  motion: "main" | "amendment" | "rearrangement";
  proposers: string | null;
  result: string;
  committeeReport: string | null;
  factions: FactionVote[];
  date: string;
  sourceUrl: string;
};
