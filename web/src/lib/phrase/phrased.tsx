import "server-only";

import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { groupTextRuns } from "./group-text-runs";
import { phraseHtml } from "./phrase-html";

/**
 * 日本語の文を文節の切れ目でだけ折り返す（「ありま／せん」のように語の途中で切らない）。
 * iPhone の Safari は word-break: auto-phrase に対応していないため、
 * サーバーで文節に分けて <wbr> を入れ、keep-all でほかの所では折り返さない。
 * 1 つの文節が行より長いときだけ、その中で折り返す（overflow-wrap: anywhere）。
 * 分け方の辞書が大きいので、サーバーで描く所だけで使う。
 */
export function Phrased({ text }: { text: string }) {
  return (
    <span
      className="phrased"
      // 切れ目を 1 つずつ要素にすると、同じ中身がページのデータにも大きく入り、一覧のページが何倍も重くなる
      dangerouslySetInnerHTML={{ __html: phraseHtml(text) }}
    />
  );
}

/**
 * 子に混じった文（文字と数）だけを Phrased で包む。リンクなどの部品はそのまま。
 * 隣り合う文はつないでから文節に分ける。
 */
export function PhrasedChildren({ children }: { children: ReactNode }) {
  const runs = groupTextRuns<ReactNode>(flattenFragments(children));
  return (
    <>
      {runs.map((run, i) =>
        run.kind === "text" ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: 並びは描くたびに同じ
          <Phrased key={i} text={run.text} />
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: 並びは描くたびに同じ
          <Fragment key={i}>{run.node}</Fragment>
        )
      )}
    </>
  );
}

/** <>…</> の中身を外に出して並べる（Children.toArray は Fragment を開かない） */
function flattenFragments(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flattenFragments(child.props.children)
      : [child]
  );
}
