/** 市会に出たものの呼び方。請願・陳情は、市民などが出した願いなので「議案」と言わない */
export function billNoun(billNumber: string | null | undefined): string {
  return billNumber?.match(/請願|陳情/)?.[0] ?? "議案";
}
