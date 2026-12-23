import type { SessionResult } from "../types/session-result";

/** 議案の id → 結果の言葉（一覧を結果で絞るため） */
export function resultLabelsOf(result: SessionResult): Record<string, string> {
  return Object.fromEntries(
    result.results.flatMap((row) => row.bills.map((id) => [id, row.label]))
  );
}

/** 議案 1 件を 1 つの印にした並び（全会一致でなかった議案は後ろにまとめる） */
export function resultMarks(row: {
  count: number;
  split: number;
}): { key: number; split: boolean }[] {
  return Array.from({ length: row.count }, (_, i) => ({
    key: i,
    split: i >= row.count - row.split,
  }));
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

/** その結果の議案が、下の一覧に 1 件でも出ているか */
export function isResultListed(
  row: { bills: string[] },
  listedIds: ReadonlySet<string>
): boolean {
  return row.bills.some((id) => listedIds.has(id));
}

/** 行を押すとどうなるかの文（一覧に 1 件も出ていない回は、押せないので null） */
export function sessionResultsHint(
  result: SessionResult,
  listedIds: ReadonlySet<string>
): string | null {
  const ids = result.results.flatMap((row) => row.bills);
  const listed = ids.filter((id) => listedIds.has(id)).length;
  if (listed === 0) return null;
  const hint = "結果を押すと、その議案だけを下に出します。";
  return listed < ids.length
    ? `${hint}要約がまだの議案は、下には出ません。`
    : hint;
}

/** 会派の賛否の文（賛否の分かる議案が無い回は、丸ばかりでも全会一致とは限らないと分かるように書く） */
export function sessionVotesNote(result: SessionResult): string {
  if (result.voted === 0) {
    return "この回は会派ごとの賛否が分からないため、全会一致だったかどうかは示していません。";
  }
  return `会派ごとの賛否が分かる${result.voted}件のうち、全会一致でなかった議案は${result.split}件です。`;
}
