import type { SessionResult } from "../types/session-result";

/** 会期のページにまだ結果が載っていない議案（packages/yokohama-data の PENDING_LABEL と同じ言葉） */
export const PENDING_LABEL = "結果待ち";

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

/** 半分の幅でも、名前・件数と印がだいたい 1 段ずつに収まる長さ */
const HALF_WIDTH_LABEL_MAX = 4;
const HALF_WIDTH_COUNT_MAX = 6;

/**
 * 結果の行を半分の幅で 2 つ並べるか（行ごとの true / false）。
 * 短い行が 2 つ続くときだけ並べる（相手がいないと、横に空きができるため）
 */
export function halfWidthRows(
  rows: readonly { label: string; count: number }[]
): boolean[] {
  const half = rows.map(() => false);
  const isShort = (i: number) =>
    i < rows.length &&
    rows[i].label.length <= HALF_WIDTH_LABEL_MAX &&
    rows[i].count <= HALF_WIDTH_COUNT_MAX;
  for (let i = 0; i < rows.length; i++) {
    if (isShort(i) && isShort(i + 1)) {
      half[i] = true;
      half[i + 1] = true;
      i++;
    }
  }
  return half;
}

/** まとめの最初の文（要約がまだの議案があるときだけ、それも数えていると書く） */
export function sessionResultsLead(
  result: SessionResult,
  hasUnsummarized: boolean
): string {
  return hasUnsummarized
    ? `${result.total}件の結果です（言葉は市会のページのまま）。要約がまだの議案も数えています。`
    : `${result.total}件の結果です（言葉は市会のページのまま）。`;
}

/** その結果の議案が、一覧に 1 件でも出ているか */
export function isResultListed(
  row: { bills: string[] },
  listedIds: ReadonlySet<string>
): boolean {
  return row.bills.some((id) => listedIds.has(id));
}

/** 図を畳んだままでも、どんな結果の回か分かる一言（多い結果を 2 つまで） */
export function sessionResultsGist(result: SessionResult): string {
  const top = result.results
    .slice(0, 2)
    .map((row) => `${row.label}${row.count}件`)
    .join("、");
  const more = result.results.length > 2 ? "など" : "";
  return `${top}${more}。議案1件を印1つで見せます`;
}

/** 行を押すとどうなるかの文（一覧に 1 件も出ていない回は、押せないので null） */
export function sessionResultsHint(
  result: SessionResult,
  listedIds: ReadonlySet<string>
): string | null {
  const ids = result.results.flatMap((row) => row.bills);
  const listed = ids.filter((id) => listedIds.has(id)).length;
  if (listed === 0) return null;
  const hint = "結果を押すと、上の一覧がその議案だけになります。";
  return listed < ids.length
    ? `${hint}要約がまだの議案は、一覧には出ません。`
    : hint;
}

/** 会派の賛否の文（賛否の分かる議案が無い回は、丸ばかりでも全会一致とは限らないと分かるように書く） */
export function sessionVotesNote(result: SessionResult): string {
  if (result.voted === 0) {
    return "この回は会派ごとの賛否が分からないため、全会一致だったかどうかは示していません。";
  }
  return `会派ごとの賛否が分かる${result.voted}件のうち、全会一致でなかった議案は${result.split}件です。`;
}
