/** 議案のページに出す、同じテーマの議案の数 */
export const THEME_NEIGHBORS = 3;

/**
 * テーマの一覧（新しい定例会から）で、その議案に近いものを選ぶ。
 *
 * 決まった議案ばかりが出ないように、いちばん新しいものではなく、出された時期の近さで選ぶ
 * （同じ近さなら新しいほう）。並びは一覧のまま。一覧に無い議案なら空。
 *
 * @param exclude ページのほかの欄に出ている議案
 */
export function pickThemeNeighbors(
  ids: readonly string[],
  id: string,
  exclude: ReadonlySet<string>,
  count = THEME_NEIGHBORS
): string[] {
  const at = ids.indexOf(id);
  if (at < 0) return [];
  return ids
    .map((other, i) => ({ other, i }))
    .filter(({ other }) => other !== id && !exclude.has(other))
    .sort((a, b) => Math.abs(a.i - at) - Math.abs(b.i - at) || a.i - b.i)
    .slice(0, count)
    .sort((a, b) => a.i - b.i)
    .map(({ other }) => other);
}
