/**
 * 要約の進み具合（トップページの終わりの「このサイトの説明について」に、一文で出す）。
 * 要約は新しい定例会から順に足していく（要約 normal・hard がそろった議案だけが published）。
 */

export type SessionForProgress = {
  id: string;
  name: string;
  start_date: string;
};

export type BillForProgress = {
  council_session_id: string | null;
  publish_status: string;
};

export type SessionProgress = { name: string; done: number; total: number };

export type SummaryProgress = {
  /** 全議案の数（会期の無い議案も含む） */
  total: number;
  /** 要約がある（公開している）議案の数 */
  summarized: number;
  /** 議案のある定例会のうち、いちばん古いものと新しいもの */
  oldestSessionName: string | null;
  newestSessionName: string | null;
  /** 新しい方から続けて全議案に要約がある定例会のうち、いちばん古いもの（無ければ null） */
  completeSinceName: string | null;
  /** その次に古い、まだ全部はそろっていない定例会（作成中）。全部そろっていれば null */
  inProgress: SessionProgress | null;
  /** 要約がまだの議案がある定例会のすべて（新しい順） */
  waiting: SessionProgress[];
};

export function computeSummaryProgress(
  sessions: SessionForProgress[],
  bills: BillForProgress[]
): SummaryProgress {
  const counts = new Map<string, { done: number; total: number }>();
  for (const b of bills) {
    if (!b.council_session_id) continue;
    const c = counts.get(b.council_session_id) ?? { done: 0, total: 0 };
    c.total += 1;
    if (b.publish_status === "published") c.done += 1;
    counts.set(b.council_session_id, c);
  }

  // 議案のある定例会を新しい順に（同じ開始日は id で並べて、毎回同じ順にする）
  const ordered = sessions
    .filter((s) => (counts.get(s.id)?.total ?? 0) > 0)
    .sort((a, b) =>
      a.start_date === b.start_date
        ? a.id.localeCompare(b.id)
        : b.start_date.localeCompare(a.start_date)
    );

  // 全体の数は全議案（会期が無い・会期表に無い議案も数える）
  const total = bills.length;
  const summarized = bills.filter(
    (b) => b.publish_status === "published"
  ).length;

  let completeSinceName: string | null = null;
  let inProgress: SessionProgress | null = null;
  for (const s of ordered) {
    const c = counts.get(s.id) ?? { done: 0, total: 0 };
    if (c.done === c.total) {
      completeSinceName = s.name;
      continue;
    }
    inProgress = { name: s.name, done: c.done, total: c.total };
    break;
  }

  return {
    total,
    summarized,
    oldestSessionName: ordered.at(-1)?.name ?? null,
    newestSessionName: ordered[0]?.name ?? null,
    completeSinceName,
    inProgress,
    waiting: ordered
      .map((s) => ({
        name: s.name,
        done: counts.get(s.id)?.done ?? 0,
        total: counts.get(s.id)?.total ?? 0,
      }))
      .filter((s) => s.done < s.total),
  };
}

/** 要約がある議案の数の一文。読めないとき・議案が無いときは空 */
export function summaryProgressLine(
  progress: Pick<SummaryProgress, "total" | "summarized"> | null
): string {
  if (!progress || progress.total === 0) return "";
  const total = progress.total.toLocaleString("ja-JP");
  if (progress.summarized === progress.total) {
    return `${total}件の議案すべてに要約があります。`;
  }
  return `${total}件の議案のうち、${progress.summarized.toLocaleString("ja-JP")}件に要約があります。`;
}

/**
 * ある定例会の議案の数。会期の途中で要約がまだの議案があるときは、
 * 載せた数だけを「全◯件」と書かず、出された数も書く。
 * 読めないときは、全部かどうか分からないので「全」を付けない
 */
export function sessionCountText(
  sessionName: string,
  shown: number,
  progress: Pick<SummaryProgress, "waiting"> | null
): string {
  if (!progress) return `${shown}件を載せています`;
  const waiting = progress.waiting.find((s) => s.name === sessionName);
  if (!waiting) return `全${shown}件`;
  return `${waiting.total}件のうち、要約ができた${waiting.done}件`;
}

/** 定例会の一覧に添える文（要約がまだの議案がある回だけ） */
export function waitingSessionNote(
  progress: Pick<SummaryProgress, "waiting"> | null
): string {
  return (progress?.waiting ?? [])
    .map(({ name, done, total }) =>
      done === 0
        ? `${name}は、要約がまだなので載せていません。`
        : `${name}は、要約がまだの${total - done}件を数えていません。`
    )
    .join("");
}
