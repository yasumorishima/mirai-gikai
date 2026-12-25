import "server-only";
// 定例会ごとの結果のまとめ（会期のページの結果の原文と会派の賛否から作ったもの）。
// リポジトリの JSON をそのまま読む（取り込みの PR を merge するとサイトも作り直される）。
// 作り方は packages/yokohama-data/src/session-results.ts
import sessionResults from "../../../../../../data/yokohama/session-results.json";
import type { SessionResult } from "../../shared/types/session-result";
import { countPetitionResults } from "../../shared/utils/vote-totals";

/** 定例会（slug）の結果のまとめ。無ければ null */
export function getSessionResult(slug: string | null): SessionResult | null {
  if (!slug) return null;
  return (sessionResults as Record<string, SessionResult>)[slug] ?? null;
}

/** 採択された請願の id */
export const getAdoptedPetitionIds = (): ReadonlySet<string> =>
  new Set(
    Object.values(sessionResults as Record<string, SessionResult>)
      .flatMap((r) => r.results)
      .filter((row) => row.label === "採択")
      .flatMap((row) => row.bills)
  );

/** これまでの請願の結果 */
export const getPetitionResults = () =>
  countPetitionResults(
    Object.values(sessionResults as Record<string, SessionResult>)
  );
