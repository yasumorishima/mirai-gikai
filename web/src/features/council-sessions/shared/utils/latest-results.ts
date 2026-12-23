import type { SessionResult } from "../types/session-result";
import { sessionStatus } from "./session-period";
import { PENDING_LABEL } from "./session-results";

/**
 * 終わった回のうち、結果と賛否がそろっているいちばん新しい回。
 * 閉会したばかりで、結果や賛否の一覧がまだ入っていない回は飛ばし、その前の回を出す。
 * 賛否は議決の日ごとに入り、多くが最終日に決まる。途中までだと、反対があった議案まで
 * 「そのほか」の印になってしまうので、半分より多く分かるまで待つ
 * （報告や撤回には賛否が無いので、全部はそろわない）
 */
export function findLatestResults<
  T extends {
    slug: string | null;
    start_date: string;
    end_date: string | null;
  },
>(
  sessions: readonly T[],
  resultOf: (slug: string | null) => SessionResult | null,
  today: string
): { session: T; slug: string; results: SessionResult } | null {
  const newestFirst = [...sessions].sort((a, b) =>
    b.start_date.localeCompare(a.start_date)
  );
  for (const session of newestFirst) {
    const { slug, start_date, end_date } = session;
    if (!slug || sessionStatus(start_date, end_date, today) !== "closed") {
      continue;
    }
    const results = resultOf(slug);
    if (!results || results.total === 0) continue;
    if (results.results.some((r) => r.label === PENDING_LABEL)) continue;
    if (results.voted * 2 <= results.total) continue;
    return { session, slug, results };
  }
  return null;
}

/** 印で見せる結果（多い順に入っているものの先頭）と、残りをまとめた一文（残りが無ければ null） */
export function pickMainResults(
  results: SessionResult["results"],
  limit: number
): { main: SessionResult["results"]; restNote: string | null } {
  const rest = results.slice(limit);
  // 印に出ない分も、全会一致でなかった数が分かるように
  const split = rest.reduce((sum, r) => sum + r.split, 0);
  const splitNote =
    split > 0 ? `（うち全会一致でなかった議案は${split}件）` : "";
  return {
    main: results.slice(0, limit),
    restNote:
      rest.length > 0
        ? `ほかに、${rest.map((r) => `${r.label}${r.count}件`).join("、")}${splitNote}`
        : null,
  };
}

/** 請願だけに使う結果の言葉 */
const PETITION_LABEL = /^(不|一部)?採択$/;

/** 採択・不採択がある回に添える説明（議案の否決と読み違えないように） */
export function petitionNote(results: SessionResult["results"]): string | null {
  return results.some((r) => PETITION_LABEL.test(r.label))
    ? "採択・不採択は、市民などが市会に出した請願の結果です。"
    : null;
}

/** 畳んだままで見せる一行：「70件のうち、可決57件、請願の不採択6件、了承4件など」 */
export function foldedResultsLine(
  { total, results }: Pick<SessionResult, "total" | "results">,
  limit: number
): string {
  const main = results.slice(0, limit).map((r) =>
    // 畳んだままでは説明が見えないので、議案の否決と読み違えないようにその場で書く
    PETITION_LABEL.test(r.label)
      ? `請願の${r.label}${r.count}件`
      : `${r.label}${r.count}件`
  );
  const more = results.length > limit ? "など" : "";
  return `${total}件のうち、${main.join("、")}${more}`;
}
