import type { SessionResult } from "../types/session-result";

/**
 * 結果の帯の長さ（いちばん多い結果を 70%）。数がある結果は、見えるように 2% より短くしない
 */
export function resultBarWidth(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.max((count / max) * 70, 2);
}

/** まとめの最初の文（要約がまだの議案があるときだけ、それも数えていると書く） */
export function sessionResultsLead(
  result: SessionResult,
  hasUnsummarized: boolean
): string {
  return hasUnsummarized
    ? `${result.total}件の議案の結果です（市会のページの言葉のまま）。要約がまだの議案も数えています。`
    : `${result.total}件の議案の結果です（市会のページの言葉のまま）。`;
}

/** 会派の賛否の文（賛否の分かる議案が無ければ null） */
export function sessionVotesNote(result: SessionResult): string | null {
  if (result.voted === 0) return null;
  return `会派ごとの賛否が分かる${result.voted}件のうち、全会一致でなかった議案は${result.split}件です。`;
}
