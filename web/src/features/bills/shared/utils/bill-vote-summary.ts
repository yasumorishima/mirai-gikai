import type { BillVote, FactionVote } from "../types/bill-vote";

/** 市の賛否一覧があるのは令和2年第3回定例会（2020年9月）から */
export const VOTES_AVAILABLE_FROM = "2020-09-01";

export type FactionStanceKind = "for" | "against" | "split" | "absent";

export type FactionStanceSummary = {
  name: string;
  kind: FactionStanceKind;
  label: string;
};

/** 会派ひとつの態度。採決に加わった人（賛成＋反対）がいなければ「欠席」 */
export function summarizeFaction(faction: FactionVote): FactionStanceSummary {
  const { name, for: yes, against: no } = faction;
  if (yes > 0 && no > 0) {
    return { name, kind: "split", label: `分かれた（賛成${yes}・反対${no}）` };
  }
  if (no > 0) return { name, kind: "against", label: "反対" };
  if (yes > 0) return { name, kind: "for", label: "賛成" };
  return { name, kind: "absent", label: "欠席" };
}

export function countVotes(vote: BillVote): { yes: number; no: number } {
  let yes = 0;
  let no = 0;
  for (const f of vote.factions) {
    yes += f.for;
    no += f.against;
  }
  return { yes, no };
}

/** 反対した人がひとりもいなければ全会一致 */
export function isUnanimous(vote: BillVote): boolean {
  return countVotes(vote).no === 0;
}

/**
 * 委員会の報告が「不採択」「否決」のとき、本会議の賛成・反対はその報告に対するもの
 * （賛成＝採択しない・可決しない側）。そのときは報告の言葉を返す
 */
export function negativeReportOf(vote: BillVote): string | null {
  if (vote.motion !== "main" || !vote.committeeReport) return null;
  return /不採択|否決/.test(vote.committeeReport) ? vote.committeeReport : null;
}

/** 見出しの一行：「全会一致で原案可決」「原案可決（賛成60・反対25）」 */
export function voteHeadline(vote: BillVote): string {
  if (isUnanimous(vote)) return `全会一致で${vote.result}`;
  const { yes, no } = countVotes(vote);
  return `${vote.result}（賛成${yes}・反対${no}）`;
}

/**
 * 先に並べる会派（多い側と違う態度の会派）と、残りの会派をまとめた一文。
 * 賛成が多ければ「反対・分かれた・欠席」を、反対が多ければ「賛成・分かれた・欠席」を並べる
 */
export function minorityFactions(vote: BillVote): {
  listed: FactionStanceSummary[];
  othersNote: string;
} {
  const { yes, no } = countVotes(vote);
  const majority: FactionStanceKind = yes >= no ? "for" : "against";
  const all = vote.factions.map(summarizeFaction);
  return {
    listed: all.filter((f) => f.kind !== majority),
    othersNote:
      majority === "for"
        ? "ほかの会派は賛成でした。"
        : "ほかの会派は反対でした。",
  };
}

/** 何についての採決か。議案そのものなら null */
export function motionLabel(vote: BillVote): string | null {
  const by = vote.proposers ? `（提出：${vote.proposers}）` : "";
  if (vote.motion === "amendment") return `修正の動議${by}`;
  if (vote.motion === "rearrangement") {
    return `予算の組み替えを求める動議${by}`;
  }
  return null;
}

/** 賛成・反対が委員会の「不採択」「否決」の報告に対するものなら、その説明 */
export function committeeReportNote(vote: BillVote): string | null {
  const report = negativeReportOf(vote);
  if (!report) return null;
  return `ここでの賛成は、委員会の報告「${report}」に賛成したということです（反対は「${report}」に反対）。`;
}

/** 「2024年12月20日の本会議」 */
export function voteDateLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}年${m}月${d}日の本会議`;
}

/** 議案そのものの採決を先に、動議はあとに（同じ種類の中は元の順） */
export function orderVotes(votes: BillVote[]): BillVote[] {
  const rank = (v: BillVote) => (v.motion === "main" ? 0 : 1);
  return [...votes].sort((a, b) => rank(a) - rank(b));
}

/** 賛否が無い議案で、市の一覧がまだ無い時期のものか（submittedOn を JST 0時にした値で判定） */
export function isBeforeVoteRecords(publishedAt: string | null): boolean {
  if (!publishedAt) return false;
  const t = Date.parse(publishedAt);
  if (Number.isNaN(t)) return false;
  return t < Date.parse(`${VOTES_AVAILABLE_FROM}T00:00:00+09:00`);
}
