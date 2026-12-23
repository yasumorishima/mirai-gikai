import { ChartNoAxesColumn, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { FoldMark } from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { PRESS_CLASS } from "@/components/press-style";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import type { CouncilSession } from "../../shared/types";
import { withWesternYear } from "../../shared/utils/group-sessions-by-year";
import {
  findLatestResults,
  foldedResultsLine,
  petitionNote,
  pickMainResults,
} from "../../shared/utils/latest-results";
import { formatSessionPeriod } from "../../shared/utils/session-period";
import { getSessionResult } from "../loaders/get-session-results";
import { MarkLegend, ResultRow } from "./session-results-summary";

/** 印で見せる結果の数（残りは一文にまとめ、トップを長くしない） */
const MAIN_RESULTS = 3;

type Props = {
  sessions: CouncilSession[];
  today: string;
};

/**
 * トップの、いちばん新しい定例会の結果の小さな図。
 * トップを短く保つため畳んでおき、閉じたままでも件数は読めるようにする。
 * くわしい図（結果ごとの議案・会派ごと）がある定例会のページへの入口にする
 */
export function LatestSessionResults({ sessions, today }: Props) {
  const latest = findLatestResults(sessions, getSessionResult, today);
  if (!latest) return null;
  const { session, slug, results } = latest;
  const { main, restNote } = pickMainResults(results.results, MAIN_RESULTS);
  const petition = petitionNote(results.results);
  return (
    <section
      aria-labelledby="latest-results-heading"
      className="rounded-2xl border border-mirai-panel bg-white"
    >
      <details>
        <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 p-4 [&::-webkit-details-marker]:hidden">
          <h2 id="latest-results-heading" className="text-lg font-bold">
            <IconLabel icon={ChartNoAxesColumn}>
              <Phrased text={`${withWesternYear(session.name)}の結果`} />
            </IconLabel>
          </h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          <span className="text-sm text-mirai-text">
            <Phrased text={foldedResultsLine(results, MAIN_RESULTS)} />
          </span>
        </summary>
        <div className="flex flex-col gap-3 px-4 pb-4">
          <p className="text-sm text-mirai-text">
            <Phrased
              text={`結果がそろった、いちばん新しい回です（${formatSessionPeriod(session.start_date, session.end_date)}・${results.total}件）。印1つが議案1件です。`}
            />
          </p>
          <ul className="flex flex-col gap-3">
            {main.map((row) => (
              <li key={row.label}>
                <ResultRow row={row} />
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1.5 text-sm text-mirai-text">
            {restNote && (
              <p>
                <Phrased text={restNote} />
              </p>
            )}
            {petition && (
              <p>
                <Phrased text={petition} />
              </p>
            )}
            {results.split > 0 && <MarkLegend />}
          </div>
          <Link
            href={routes.sessionBills(slug) as Route}
            className={`flex min-h-12 items-center justify-between gap-2 rounded-2xl px-4 py-2 text-base font-bold ${PRESS_CLASS}`}
          >
            <span>
              <Phrased text={`くわしい図と、${results.total}件の議案を見る`} />
            </span>
            <ChevronRight
              className="size-5 shrink-0 text-primary-accent"
              aria-hidden
            />
          </Link>
        </div>
      </details>
    </section>
  );
}
