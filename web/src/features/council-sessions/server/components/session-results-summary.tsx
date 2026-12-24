import { ChevronRight } from "lucide-react";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { SessionResultLink } from "../../client/components/session-result-link";
import type { SessionResult } from "../../shared/types/session-result";
import {
  halfWidthRows,
  isResultListed,
  resultMarks,
  sessionResultsHint,
  sessionResultsLead,
  sessionVotesNote,
} from "../../shared/utils/session-results";

type Props = {
  slug: string;
  results: SessionResult;
  /** 要約がまだの議案がある回か */
  hasUnsummarized: boolean;
  /** 下の一覧に出ている議案の id（1 件も出ていない結果の行は押せなくする） */
  listedIds: ReadonlySet<string>;
};

/**
 * 終わった定例会の結果のまとめ。議案 1 件を 1 つの印にし、結果ごとに並べる。
 * 行を押すと、下の一覧がその結果の議案だけになる。
 * 評価の言葉は書かず、印の形（丸・四角）は全会一致でなかった議案かどうかだけを表す
 */
export function SessionResultsSummary({
  slug,
  results,
  hasUnsummarized,
  listedIds,
}: Props) {
  const hint = sessionResultsHint(results, listedIds);
  const half = halfWidthRows(results.results);
  const votesNote = sessionVotesNote(results);
  return (
    <section
      aria-labelledby="session-results-heading"
      className="rounded-2xl border border-mirai-panel bg-white p-4 md:p-6"
    >
      <h2
        id="session-results-heading"
        className="mb-2 text-lg font-bold text-black"
      >
        この定例会に出された議案の結果
      </h2>
      <p className="mb-2 text-sm text-mirai-text">
        <Phrased text={sessionResultsLead(results, hasUnsummarized)} />
      </p>
      <p className="mb-2 text-sm text-mirai-text">
        <Phrased text="印1つが議案1件です。" />
        {hint && (
          <span className="print:hidden">
            <Phrased text={hint} />
          </span>
        )}
      </p>
      {/* <li> の中はふりがなを付けると丸ごと書き換わり、リンクがページの読み直しになって
          一覧まで動かない。リンクそのものに付くように、<li> を使わずに並びを伝える */}
      <div
        role="list"
        className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 big-text:grid-cols-1 large-font:max-md:grid-cols-1"
      >
        {results.results.map((row, index) => (
          <div
            role="listitem"
            key={row.label}
            className={`break-inside-avoid *:h-full ${half[index] ? "" : "col-span-full"}`}
          >
            {isResultListed(row, listedIds) ? (
              <SessionResultLink
                href={routes.sessionBillsByResult(slug, row.label)}
                className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2.5 ${PRESS_CLASS}`}
              >
                <ResultRow row={row} />
                <ChevronRight
                  aria-hidden
                  className="size-5 shrink-0 text-primary-accent print:hidden"
                />
              </SessionResultLink>
            ) : (
              <div className="flex min-h-12 items-center rounded-xl border border-mirai-border px-3 py-2.5">
                <ResultRow row={row} />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-1.5 text-sm text-mirai-text">
        {results.split > 0 && <MarkLegend />}
        <p>
          <Phrased text={votesNote} />
        </p>
      </div>
    </section>
  );
}

/** 結果の言葉・件数・議案の印の 1 行（トップの小さな図でも使う） */
export function ResultRow({ row }: { row: SessionResult["results"][number] }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="flex flex-wrap items-baseline gap-x-3 text-base">
        <span className="font-bold text-black">{row.label}</span>
        <span className="text-mirai-text">{`${row.count}件`}</span>
        {row.split > 0 && (
          <span className="sr-only">{`うち全会一致でなかった議案${row.split}件`}</span>
        )}
      </span>
      <span aria-hidden="true" className="flex flex-wrap gap-1">
        {resultMarks(row).map((mark) => (
          <Mark key={mark.key} split={mark.split} />
        ))}
      </span>
    </span>
  );
}

/** 丸と四角の印の説明（全会一致でなかった議案がある回だけ出す） */
export function MarkLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      <li className="flex items-center gap-1.5">
        <Mark split />
        <span>全会一致でなかった議案</span>
      </li>
      <li className="flex items-center gap-1.5">
        <Mark split={false} />
        <span>そのほかの議案</span>
      </li>
    </ul>
  );
}

/** 議案 1 件の印（会派の図でも使う）。白い四角は全会一致でなかった議案。
 * 丸は塗りつぶし、刷るときも塗りを残す（線を太くして埋めると、太さが整数に丸められて真ん中に穴が空く） */
export function Mark({ split }: { split: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`size-3 shrink-0 border-2 border-mirai-mark ${
        split
          ? "rounded-[2px]"
          : "rounded-full bg-mirai-mark [print-color-adjust:exact]"
      }`}
    />
  );
}
