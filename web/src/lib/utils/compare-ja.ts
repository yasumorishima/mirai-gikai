const PLAIN = new Intl.Collator("ja");
const NUMERIC = new Intl.Collator("ja", { numeric: true });

/**
 * 日本語の並び順で比べる（sort に渡す）。
 *
 * `a.localeCompare(b, "ja", { numeric: true })` は比べるたびに並び順の道具を作り直し、
 * 全部の議案を並べると目に見える計算になるので、1 つを使い回す。結果は同じ
 */
export const compareJa = (a: string, b: string): number => PLAIN.compare(a, b);

/** 中の数字を数として比べる（「市第2号」が「市第10号」より先） */
export const compareJaNumeric = (a: string, b: string): number =>
  NUMERIC.compare(a, b);
