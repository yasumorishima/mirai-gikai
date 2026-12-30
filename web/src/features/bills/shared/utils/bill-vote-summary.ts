import type { BillVote, FactionVote } from "../types/bill-vote";

/** 市の賛否一覧があるのは令和2年第3回定例会（2020年9月）から */
export const VOTES_AVAILABLE_FROM = "2020-09-01";

export type FactionStanceKind = "for" | "against" | "split" | "absent";

export type FactionStanceSummary = {
  name: string;
  kind: FactionStanceKind;
  label: string;
};

/**
 * 会派ひとつの態度。採決に加わった人（賛成＋反対）がいなければ「欠席」。
 * report を渡すと（委員会の報告が「不採択」「否決」のとき）、何への賛成・反対かを書く
 */
export function summarizeFaction(
  faction: FactionVote,
  report: string | null = null
): FactionStanceSummary {
  const { name, for: yes, against: no } = faction;
  const to = report ? `「${report}」に` : "";
  if (yes > 0 && no > 0) {
    return {
      name,
      kind: "split",
      label: `分かれた（${to}賛成${yes}・反対${no}）`,
    };
  }
  if (no > 0) return { name, kind: "against", label: `${to}反対` };
  if (yes > 0) return { name, kind: "for", label: `${to}賛成` };
  return { name, kind: "absent", label: "欠席" };
}

/** その採決の会派ごとの態度（PDF の会派の順） */
export function summarizeFactions(vote: BillVote): FactionStanceSummary[] {
  const report = negativeReportOf(vote);
  return vote.factions.map((f) => summarizeFaction(f, report));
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
  const report = negativeReportOf(vote);
  const to = report ? `「${report}」に` : "";
  const all = summarizeFactions(vote);
  return {
    listed: all.filter((f) => f.kind !== majority),
    othersNote:
      majority === "for"
        ? `ほかの会派は${to}賛成でした。`
        : `ほかの会派は${to}反対でした。`,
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

/** 議案ページの頭に出す、いつ・どう決まったか（継続した議案で採決が 2 回あれば新しい方）。賛否の記録が無ければ null */
export function decisionLine(votes: readonly BillVote[]): string | null {
  const main = votes.filter((v) => v.motion === "main");
  if (main.length === 0) return null;
  const vote = main.reduce((a, b) => (b.date > a.date ? b : a));
  const report = negativeReportOf(vote);
  const { yes, no } = countVotes(vote);
  // 賛否の欄と違ってここには説明が無いので、何への賛成かを文の中に書く
  const headline =
    report && !isUnanimous(vote)
      ? `${vote.result}（委員会の「${report}」の報告に賛成${yes}・反対${no}）`
      : voteHeadline(vote);
  return `${voteDateLabel(vote.date)}：${headline}`;
}

/** 議案そのものの採決を先に、動議はあとに（同じ種類の中は元の順） */
export function orderVotes(votes: BillVote[]): BillVote[] {
  const rank = (v: BillVote) => (v.motion === "main" ? 0 : 1);
  return [...votes].sort((a, b) => rank(a) - rank(b));
}

/**
 * 賛否が無い議案で、市の一覧がまだ無い時期（令和2年第3回定例会より前）の会期のものか。
 * 報告（市報など）は本会議で採決しないので、時期にかかわらず false
 */
export function isBeforeVoteRecords(
  sessionStartDate: string | null,
  billNumber: string
): boolean {
  if (!sessionStartDate || billNumber.includes("報")) return false;
  return sessionStartDate.slice(0, 10) < VOTES_AVAILABLE_FROM;
}

/**
 * 委員会にかけず本会議だけで決めたか。市の賛否一覧は、委員会にかけた議案に必ず委員会の報告を
 * 書くので、議案そのものの採決に報告が無ければかけていない（人事の議案と、多くの議員提出議案）。
 * 逆は言えない（委員会にかけていないと見られる議員提出議案に、報告が書かれていることがある）。
 * 賛否の記録が無ければ分からないので false
 */
export function decidedWithoutCommittee(votes: BillVote[]): boolean {
  const main = votes.filter((v) => v.motion === "main");
  return main.length > 0 && main.every((v) => !v.committeeReport);
}

/** カードに並べる会派の数の上限（残りは「ほか◯」） */
const CARD_FACTION_LIMIT = 3;

/** カードと定例会のまとめでは会派名の末尾の「横浜市会議員団」を省く（議案ページの賛否は省かない） */
export function shortFactionName(name: string): string {
  return name.replace(/横浜市会議員団$/, "") || name;
}

/**
 * 議案カードに出す一行。議案そのものの採決で少ない側に回った会派を並べる
 * （ふつうは「反対した会派：日本共産党、井上さくら」）。全会一致・賛否が無いときは null。
 * - 反対が多くて否決などになったときは、少ない側の「賛成した会派」
 * - 委員会の報告が「不採択」「否決」のときの賛成・反対はその報告に対するものなので、
 *   報告に反対した側は「採択を求めた会派」「可決を求めた会派」と書く
 * - 会派の中で分かれたら「（一部）」。同じ名前（無所属など）は 1 つにまとめる
 * - first の会派（短い名前）は先頭に出す（会派で絞った一覧で「ほか◯」に隠れないように）
 */
export function oppositionNote(
  votes: BillVote[],
  first?: string
): string | null {
  const main = votes.filter((v) => v.motion === "main");
  if (main.length === 0) return null;
  // 継続した議案で採決が 2 回あれば新しい方
  const vote = main.reduce((a, b) => (b.date > a.date ? b : a));
  if (isUnanimous(vote)) return null;
  const { yes, no } = countVotes(vote);
  // 少ない側（同数なら反対の側）
  const side: "for" | "against" = no <= yes ? "against" : "for";
  const names = [
    ...new Set(
      vote.factions
        .filter((f) => f[side] > 0)
        .map((f) => {
          const other = side === "for" ? f.against : f.for;
          const name = shortFactionName(f.name);
          return other > 0 ? `${name}（一部）` : name;
        })
    ),
  ];
  if (names.length === 0) return null;
  if (first) {
    const isFirst = (n: string) => n === first || n === `${first}（一部）`;
    names.sort((a, b) => Number(isFirst(b)) - Number(isFirst(a)));
  }
  const shown = names.slice(0, CARD_FACTION_LIMIT).join("、");
  const rest = names.length - CARD_FACTION_LIMIT;
  const report = negativeReportOf(vote);
  let head: string;
  if (report) {
    const wanted = report.includes("不採択") ? "採択" : "可決";
    head =
      side === "against"
        ? `${wanted}を求めた会派`
        : `「${report}」に賛成した会派`;
  } else {
    head = side === "against" ? "反対した会派" : "賛成した会派";
  }
  return `${head}：${shown}${rest > 0 ? `、ほか${rest}` : ""}`;
}
