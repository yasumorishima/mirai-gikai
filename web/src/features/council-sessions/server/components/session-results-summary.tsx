import { Phrased } from "@/lib/phrase/phrased";
import type { SessionResult } from "../../shared/types/session-result";
import {
  resultBarWidth,
  sessionResultsLead,
  sessionVotesNote,
} from "../../shared/utils/session-results";

type Props = {
  results: SessionResult;
  /** 要約がまだの議案がある回か */
  hasUnsummarized: boolean;
};

/**
 * 終わった定例会の結果のまとめ（結果ごとの議案の数・全会一致でなかった議案の数）。
 * 評価の言葉は書かず、数だけを出す。帯の長さは数を目で見るためのもので、読み上げでは数を読む
 */
export function SessionResultsSummary({ results, hasUnsummarized }: Props) {
  const max = Math.max(...results.results.map((row) => row.count), 1);
  const votesNote = sessionVotesNote(results);
  return (
    <section
      aria-labelledby="session-results-heading"
      className="rounded-2xl bg-white p-4 md:p-6"
    >
      <h2
        id="session-results-heading"
        className="mb-2 text-lg font-bold text-black"
      >
        この定例会に出された議案の結果
      </h2>
      <p className="mb-4 text-sm text-mirai-text">
        <Phrased text={sessionResultsLead(results, hasUnsummarized)} />
      </p>
      <table className="w-full border-collapse text-base">
        <caption className="sr-only">結果ごとの議案の数</caption>
        <tbody>
          {results.results.map((row) => (
            <tr key={row.label}>
              <th
                scope="row"
                className="w-24 whitespace-nowrap py-1 pr-3 text-left font-bold text-black"
              >
                {row.label}
              </th>
              <td className="py-1">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-3 rounded-full bg-primary"
                    style={{ width: `${resultBarWidth(row.count, max)}%` }}
                  />
                  <span className="whitespace-nowrap text-mirai-text">
                    {row.count}件
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {votesNote && (
        <p className="mt-4 text-sm text-mirai-text">
          <Phrased text={votesNote} />
        </p>
      )}
    </section>
  );
}
