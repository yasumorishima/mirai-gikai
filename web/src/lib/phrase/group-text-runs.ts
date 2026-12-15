/** 文字のまとまり（隣り合う文字と数をつないだもの）か、それ以外の部品 */
export type TextRun<T> =
  | { kind: "text"; text: string }
  | { kind: "node"; node: T };

/**
 * JSX の子の並び（["みらい議会", "（以下…）", <a/>, "。"] など）を、
 * 隣り合う文字と数をつないだ文と、それ以外の部品とに分ける。
 * 文を部品ごとに分けて文節に切ると、つなぎ目で切れ目がずれるため。
 * null・undefined・true・false は React と同じく何も出さないので捨てる。
 */
export function groupTextRuns<T>(
  children: ReadonlyArray<T | string | number | boolean | null | undefined>
): TextRun<T>[] {
  const runs: TextRun<T>[] = [];
  for (const child of children) {
    if (child == null || typeof child === "boolean") continue;
    if (typeof child === "string" || typeof child === "number") {
      const last = runs.at(-1);
      if (last?.kind === "text") {
        last.text += String(child);
      } else {
        runs.push({ kind: "text", text: String(child) });
      }
      continue;
    }
    runs.push({ kind: "node", node: child as T });
  }
  return runs.filter((run) => run.kind === "node" || run.text !== "");
}
