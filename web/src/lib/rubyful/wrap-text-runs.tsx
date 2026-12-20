import { Children, type ReactNode } from "react";

/**
 * 並んだ文字（文字列・数）をひとつの <span> にまとめる。
 *
 * ふりがなは文字を <ruby> に置き換えて付く。flex の中に文字をじかに置くと、
 * 置き換わった <ruby> が 1 つずつ別の並びの要素になり、縦に積まれたり
 * gap の分だけ間が空いたりする。文字を <span> に入れておけば崩れない。
 */
export function wrapTextRuns(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  let run: (string | number)[] = [];
  const flush = () => {
    if (run.length === 0) return;
    out.push(<span key={`text-${out.length}`}>{run.join("")}</span>);
    run = [];
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      run.push(child);
    } else {
      flush();
      out.push(child);
    }
  }
  flush();
  return out;
}
