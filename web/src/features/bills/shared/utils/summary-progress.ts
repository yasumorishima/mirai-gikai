/**
 * 要約の進み具合（トップページに出す）。
 * 要約は新しい定例会から順に毎日足していく（要約 normal・hard がそろった議案だけが published）。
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
  /** 全議案の数 */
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

  let total = 0;
  let summarized = 0;
  for (const s of ordered) {
    const c = counts.get(s.id);
    if (!c) continue;
    total += c.total;
    summarized += c.done;
  }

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
  };
}
