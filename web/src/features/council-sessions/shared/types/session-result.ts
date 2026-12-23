// 定例会ごとの結果のまとめ（data/yokohama/session-results.json の 1 回分）。
// 作り方は packages/yokohama-data/src/session-results.ts
export type SessionResult = {
  /** その回の議案の数（サイトの議案の行と同じ数え方） */
  total: number;
  /** 結果の言葉（会期のページの原文）と件数。多い順 */
  results: {
    label: string;
    count: number;
    /** count のうち、全会一致でなかった議案の数（賛否が分からない議案は入らない） */
    split: number;
    /** 議案の id */
    bills: string[];
  }[];
  /** 本会議の採決の賛否が分かる議案の数 */
  voted: number;
  /** そのうち全会一致でなかった（反対が 1 人でもいた）議案の数 */
  split: number;
};
