import "server-only";

import { Fragment } from "react";
import { splitPhrases } from "./split-phrases";

/**
 * 日本語の文を文節の切れ目でだけ折り返す（「ありま／せん」のように語の途中で切らない）。
 * iPhone の Safari は word-break: auto-phrase に対応していないため、
 * サーバーで文節に分けて <wbr> を入れ、keep-all でほかの所では折り返さない。
 * 1 つの文節が行より長いときだけ、その中で折り返す（overflow-wrap: anywhere）。
 * 分け方の辞書が大きいので、サーバーで描く所だけで使う。
 */
export function Phrased({ text }: { text: string }) {
  let offset = 0;
  return (
    <span className="[word-break:keep-all] [overflow-wrap:anywhere]">
      {splitPhrases(text).map((phrase, i) => {
        const key = offset;
        offset += phrase.length;
        return (
          <Fragment key={key}>
            {i > 0 && <wbr />}
            {phrase}
          </Fragment>
        );
      })}
    </span>
  );
}
