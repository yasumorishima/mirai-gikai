// 定例会ごとの結果のまとめ（data/yokohama/session-results.json の 1 回分）。
// 作り方は packages/yokohama-data/src/session-results.ts
export type SessionResult = {
  /** 会期のページの議案の数 */
  total: number;
  /** 結果の言葉（会期のページの原文）と件数。多い順 */
  results: { label: string; count: number }[];
  /** 本会議の採決の賛否が分かる議案の数 */
  voted: number;
  /** そのうち反対した人（少ない側）がいた議案の数 */
  split: number;
};
