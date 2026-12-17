// 議案の始まる日（施行日など）。要約を書くときに議案の PDF から取り出した事実。
// 作り方は packages/yokohama-data/src/bill-starts.ts
export type BillStart = {
  /** YYYY-MM-DD */
  date: string;
  /** 議案の一部だけがその日から始まるときの、その部分の短い説明 */
  what?: string;
};
