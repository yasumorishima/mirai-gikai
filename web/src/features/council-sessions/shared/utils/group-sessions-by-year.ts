import type { CouncilSession } from "../types";

export type SessionLink = {
  /** ボタンに出す短い名前（例：第4回・臨時会） */
  label: string;
  /** 読み上げ用のもとの名前（例：令和8年第4回定例会） */
  name: string;
  slug: string;
};

export type SessionYearGroup = {
  /** 例：令和8年 */
  year: string;
  /** 回の順（第1回が先） */
  sessions: SessionLink[];
};

const YEAR_PATTERN = /^((?:令和|平成)(?:元|\d+)年)/;
const REGULAR_PATTERN = /第(\d+)回定例会/;
const EXTRA_PATTERN = /第(\d+)回臨時会/;

function yearOf(session: CouncilSession): string {
  const m = session.name.match(YEAR_PATTERN);
  if (m) return m[1];
  // 名前に元号が無いときは開始日から令和の年を出す（ほかの回と同じ行に入れる）
  const y = Number(session.start_date.slice(0, 4));
  // 令和は 2019-05-01 から
  if (Number.isFinite(y) && session.start_date >= "2019-05-01") {
    const reiwa = y - 2018;
    return `令和${reiwa === 1 ? "元" : reiwa}年`;
  }
  return `${session.start_date.slice(0, 4)}年`;
}

function shortLabel(session: CouncilSession, extraCount: number): string {
  const regular = session.name.match(REGULAR_PATTERN);
  if (regular) return `第${regular[1]}回`;
  const extra = session.name.match(EXTRA_PATTERN);
  if (extra) return extraCount > 1 ? `臨時会${extra[1]}` : "臨時会";
  // 知らない形は、年を取った残りをそのまま出す
  return session.name.replace(YEAR_PATTERN, "") || session.name;
}

/**
 * 定例会を年ごとにまとめる。新しい年が先、年の中は開始日の古い順。
 * slug の無い定例会はリンクを作れないので外す。
 */
export function groupSessionsByYear(
  sessions: CouncilSession[]
): SessionYearGroup[] {
  const withSlug = sessions.filter(
    (s): s is CouncilSession & { slug: string } => Boolean(s.slug)
  );

  const byYear = new Map<string, (CouncilSession & { slug: string })[]>();
  for (const s of withSlug) {
    const year = yearOf(s);
    const list = byYear.get(year) ?? [];
    list.push(s);
    byYear.set(year, list);
  }

  const groups = Array.from(byYear.entries()).map(([year, list]) => {
    const sorted = [...list].sort(
      (a, b) =>
        a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id)
    );
    const extraCount = sorted.filter((s) => EXTRA_PATTERN.test(s.name)).length;
    return {
      year,
      latestStart: sorted[sorted.length - 1].start_date,
      sessions: sorted.map((s) => ({
        label: shortLabel(s, extraCount),
        name: s.name,
        slug: s.slug,
      })),
    };
  });

  groups.sort((a, b) => b.latestStart.localeCompare(a.latestStart));
  return groups.map(({ year, sessions }) => ({ year, sessions }));
}

/**
 * 「令和8年」→「令和8年（2026年）」、「令和8年第4回定例会」→「令和8年（2026年）第4回定例会」。
 * 和暦だけだと西暦の年が分からない人がいるため（ブラウザの翻訳でも、和暦だけだと
 * 「令和8年」が 2020 年と訳される）。和暦で始まらなければそのまま返す。
 */
export function withWesternYear(name: string): string {
  const m = name.match(/^(令和|平成)(元|\d+)年(?!（)/);
  if (!m) return name;
  const n = m[2] === "元" ? 1 : Number(m[2]);
  const western = (m[1] === "令和" ? 2018 : 1988) + n;
  return `${m[0]}（${western}年）${name.slice(m[0].length)}`;
}
