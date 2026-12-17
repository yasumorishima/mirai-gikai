import { Phrased } from "@/lib/phrase/phrased";
import type { SessionResult } from "../../shared/types/session-result";

type Props = {
  results: SessionResult;
};

/**
 * 終わった定例会の結果のまとめ（結果ごとの議案の数・会派の賛否が分かれた議案の数）。
 * 評価の言葉は書かず、数だけを出す。帯の長さは数を目で見るためのもので、読み上げでは数を読む
 */
export function SessionResultsSummary({ results }: Props) {
  const max = Math.max(...results.results.map((row) => row.count), 1);
  return (
    <section
      aria-labelledby="session-results-heading"
      className="rounded-2xl bg-white p-4 md:p-6"
    >
      <h2
        id="session-results-heading"
        className="mb-2 text-lg font-bold text-black"
      >
        この定例会の結果
      </h2>
      <p className="mb-4 text-sm text-mirai-text">
        <Phrased
          text={`${results.total}件の議案の結果です（市会のページの言葉のまま）。要約がまだの議案も数えています。`}
        />
      </p>
      <table className="w-full border-collapse text-base">
        <caption className="sr-only">結果ごとの議案の数</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">結果</th>
            <th scope="col">議案の数</th>
          </tr>
        </thead>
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
                    style={{
                      width: `${Math.max((row.count / max) * 70, 2)}%`,
                    }}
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
      {results.voted > 0 && (
        <p className="mt-4 text-sm text-mirai-text">
          <Phrased
            text={`会派ごとの賛否が分かる ${results.voted}件のうち、賛否が分かれた議案は ${results.split}件です。`}
          />
        </p>
      )}
    </section>
  );
}
