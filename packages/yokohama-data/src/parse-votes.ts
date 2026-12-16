import { JSDOM } from "jsdom";

/**
 * 横浜市会「賛否一覧」（kaihabetsu.html）の PDF から、会派ごとの賛否を読む（令和2年第3回定例会から）。
 *
 * PDF は本会議の議決の日ごとに 1 本。表は議員ひとりずつの列（○賛成・×反対・空欄 投票なし・／欠席・除 除斥）で、
 * 列の上に会派の略称（その会派の列のまん中）、末尾に略称の凡例（自･･･自由民主党 など）がある。
 * ここで扱う座標は、x が行（議案・上の行ほど小さい）、y が列（議員・左の列ほど小さい）。
 * PDF のページの置き方の違いは votes-pdf.ts の readPdfItems でそろえる。
 * 取り込むのは事実（番号・結果・誰が○×か）だけで、件名などの文は持たない。
 */

/** PDF の 1 つの文字列と、その位置（x＝行の向き・y＝列の向き） */
export type PdfTextItem = { s: string; x: number; y: number };

export type FactionVote = {
  /** 略称（PDF の列の見出し） */
  abbr: string;
  /** 凡例の名前（例「自由民主党」・1 人の会派は議員の名前） */
  name: string;
  for: number;
  against: number;
  /** 欠席（退席） */
  absent: number;
};

export type VoteRow = {
  /** 議案番号（NFKC で揃えたもの・例「市第47号議案」） */
  billNumber: string;
  /** main＝議案そのもの、amendment＝修正の動議 */
  motion: "main" | "amendment";
  /** 修正の動議の提出者（例「いそべ尚哉君ほか７名」） */
  proposers: string | null;
  /** 本会議の結果（例「原案可決」） */
  result: string | null;
  /**
   * 委員会の報告（例「不採択」）。これがあるとき○×は「委員会の報告に賛成／反対」の意味
   * （請願で「不採択」の報告に○なら、請願を採択しないほうに賛成）
   */
  committeeReport: string | null;
  factions: FactionVote[];
};

/** 印の字の揺れ（〇 漢数字のゼロ・◯ 大きな丸・/ 半角 など）をそろえる */
const MARK_OF: Record<string, Mark> = {
  "○": "○",
  〇: "○",
  "◯": "○",
  "×": "×",
  "✕": "×",
  "╳": "×",
  "／": "／",
  "/": "／",
  除: "除",
};
type Mark = "○" | "×" | "／" | "除";
export function markOf(s: string): Mark | null {
  return MARK_OF[s.trim()] ?? null;
}
/** 行の頭の議案番号（NFKC のあと。例「市第47号議案」「請願第5号」「決算市第1号」「諮問市第4号」） */
const LINE_STARTS_WITH_NUMBER = /^[^第\s]{0,6}第\d+(号議案|号|議案)/;

export function normalizeText(s: string): string {
  return s.normalize("NFKC").replace(/\s+/g, "");
}

/** 近い値をまとめる（並べて、前の値との差が tol 以下なら同じ） */
export function cluster(values: number[], tol: number): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[][] = [];
  for (const v of sorted) {
    const last = out.at(-1);
    if (last && v - (last.at(-1) as number) <= tol) last.push(v);
    else out.push([v]);
  }
  return out.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
}

/** 凡例「自･･･自由民主党」「維・・・日本維新の会」から 略称 → 名前 */
export function parseLegend(items: PdfTextItem[]): Map<string, string> {
  const legend = new Map<string, string>();
  for (const it of items) {
    const m = it.s.match(/^(\S)\s*(?:･{2,}|・{2,}|…+)\s*(.+)$/);
    if (m) legend.set(m[1], m[2].trim());
  }
  return legend;
}

/**
 * 議員の列（左から順）を会派に分ける。会派の略称は、その会派の列のまん中に置かれているので、
 * 「各会派の列の両端の中点」が略称の位置にいちばん近くなる分け方を探す（連続した区切り・動的計画法）。
 * 戻り値は各列の会派の番号（headers の順）。
 */
export function assignColumnsToFactions(
  columns: number[],
  headers: number[]
): number[] {
  const n = columns.length;
  const k = headers.length;
  if (k === 0 || n < k) {
    throw new Error(`会派 ${k} に対して議員の列が ${n} しかない`);
  }
  const INF = Number.POSITIVE_INFINITY;
  // best[j][i]：先頭の j 会派で列 0..i-1 を使い切るときの最小のずれ
  const best = Array.from({ length: k + 1 }, () => Array(n + 1).fill(INF));
  const from = Array.from({ length: k + 1 }, () => Array(n + 1).fill(-1));
  best[0][0] = 0;
  for (let j = 1; j <= k; j++) {
    for (let i = j; i <= n - (k - j); i++) {
      for (let s = j - 1; s < i; s++) {
        if (best[j - 1][s] === INF) continue;
        const center = (columns[s] + columns[i - 1]) / 2;
        const cost = best[j - 1][s] + Math.abs(center - headers[j - 1]);
        if (cost < best[j][i]) {
          best[j][i] = cost;
          from[j][i] = s;
        }
      }
    }
  }
  if (best[k][n] / k > 3) {
    throw new Error(
      `会派の見出しと議員の列が合わない（1 会派あたりのずれ ${(best[k][n] / k).toFixed(1)}）`
    );
  }
  const out = Array(n).fill(-1);
  let i = n;
  for (let j = k; j >= 1; j--) {
    const s = from[j][i];
    for (let c = s; c < i; c++) out[c] = j - 1;
    i = s;
  }
  return out;
}

function nearestIndex(values: number[], v: number): number {
  let best = -1;
  let dist = Number.POSITIVE_INFINITY;
  values.forEach((x, i) => {
    const d = Math.abs(x - v);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return best;
}

export type ColumnHeadings = { resultY: number; reportY: number };

/** 表の見出し「結果」「委員会報告」の位置（列の向き） */
export function findColumnHeadings(
  items: PdfTextItem[]
): ColumnHeadings | null {
  // 議員の名前に同じ字があることもあるので、いちばん上の行（x が最も小さい）のものを使う
  const find = (re: RegExp) =>
    items
      .filter((it) => re.test(normalizeText(it.s)))
      .sort((a, b) => a.x - b.x)[0];
  const result = find(/^結(果)?$/);
  const report = find(/^委員会報告$/);
  return result && report ? { resultY: result.y, reportY: report.y } : null;
}

/**
 * 1 ページを読む。legend は PDF 全体の凡例（凡例は最後のページにだけあることがある）。
 */
export function parseVotePage(
  items: PdfTextItem[],
  legend: Map<string, string>,
  previousHeadings: ColumnHeadings | null = null
): VoteRow[] {
  const marks = items.filter((it) => markOf(it.s) !== null);
  if (marks.length === 0) return [];
  const firstColumn = Math.min(...marks.map((m) => m.y));
  const firstRow = Math.min(...marks.map((m) => m.x));

  // 「結果」「委員会報告」の見出しの位置で、件名・結果・委員会報告の列を分ける
  // （結果が「附帯意見を付／し原案可決」と 2 行に折り返すこともあるので、字ではなく位置で読む）。
  // 2 ページ目に見出しが無い PDF もあるので、そのときは前のページの位置を使う
  const headings = findColumnHeadings(items) ?? previousHeadings;
  if (!headings) {
    throw new Error("「結果」「委員会報告」の見出しが見つからない");
  }
  const { resultY, reportY } = headings;
  const gap = reportY - resultY;
  const resultStart = resultY - gap * 0.6;
  const reportStart = reportY - gap * 0.5;
  // 表の大きさは PDF ごとに違う（2 倍以上のものもある）。見出しの間隔（ふつう約 27）で幅をそろえる
  const scale = Math.max(1, gap / 27);
  const rowReach = 12 * scale;
  const wrapReach = 6 * scale;
  const tableEnd = firstColumn - 5;

  // 会派の略称：凡例にある 1 字で、議員の列の範囲にあり、議案の行より上。
  // 議員の名前にも同じ字（「白井」の「井」など）があるので、いちばん上の行（x が最も小さい）だけを取る
  const candidates = items.filter(
    (it) =>
      legend.has(it.s.trim()) && it.y >= firstColumn - 5 && it.x < firstRow - 30
  );
  if (candidates.length === 0) return [];
  const topX = Math.min(...candidates.map((h) => h.x));
  const headers = candidates
    .filter((h) => h.x <= topX + 1.5)
    .sort((a, b) => a.y - b.y);
  const headerX = Math.max(...headers.map((h) => h.x));

  // 議員の列：略称と最初の行のあいだにある名前の字の y（議長の列は○×が無いので名前で取る）
  const nameItems = items.filter(
    (it) =>
      it.x > headerX + 3 &&
      it.x < firstRow - 3 &&
      it.y >= firstColumn - 5 &&
      it.s.trim().length > 0 &&
      markOf(it.s) === null
  );
  const columns = cluster(
    nameItems.map((it) => it.y),
    3
  );
  // 令和2年第3回より前の、会派ごとに 1 列の古い形（議員の数が分からない）は読まない
  if (columns.length <= headers.length) return [];
  const factionOf = assignColumnsToFactions(
    columns,
    headers.map((h) => h.y)
  );

  const rows = cluster(
    marks.map((m) => m.x),
    2
  );

  const out: VoteRow[] = [];
  for (const rowX of rows) {
    // 行の左側の文字（番号と件名）
    const left = items.filter(
      (it) =>
        it.y < resultStart &&
        Math.abs(it.x - rowX) <= rowReach &&
        markOf(it.s) === null
    );
    // 番号は「市第 128 号議案」と空白が入ったり「請願第」「５」「号」と分かれたりするので、
    // 同じ高さの文字を左からつないでから読む
    const lines = cluster(
      left.map((it) => it.x),
      1.5
    )
      .map((lx) => ({
        x: lx,
        text: normalizeText(
          left
            .filter((it) => Math.abs(it.x - lx) <= 1.5)
            .sort((a, b) => a.y - b.y)
            .map((it) => it.s)
            .join("")
        ),
      }))
      .sort((a, b) => a.x - b.x);
    const numberLine = lines
      .filter((l) => LINE_STARTS_WITH_NUMBER.test(l.text))
      .sort((a, b) => Math.abs(a.x - rowX) - Math.abs(b.x - rowX))[0];
    if (!numberLine) {
      // 番号の欄が「―」の行（議長の辞職の許可・市長の退職の同意など）は議案ではないので読まない
      // （番号らしい字がどこかにあるのに読めないときは、読み違いなので止める）
      const nearby = lines.filter((l) => Math.abs(l.x - rowX) <= wrapReach);
      if (
        nearby.some((l) => l.text.length > 1) &&
        !nearby.some((l) => /第|号/.test(l.text))
      ) {
        continue;
      }
      throw new Error(`行 x=${rowX.toFixed(1)} の議案番号が見つからない`);
    }
    // 市の PDF に「交第１議案」と「号」が抜けたものがあるので補う
    const billNumber = (
      numberLine.text.match(LINE_STARTS_WITH_NUMBER)?.[0] as string
    ).replace(/第(\d+)議案$/, "第$1号議案");
    // 件名は番号の行とその上下の折り返しだけ（隣の議案の件名を混ぜない）
    const text = lines
      .filter((l) => Math.abs(l.x - numberLine.x) <= wrapReach)
      .map((l) => l.text)
      .join("");
    const isAmendment = /修正の動議/.test(text);
    const proposers = isAmendment
      ? (text.match(/提出者[:：](.+?)[)）]/)?.[1] ?? null)
      : null;
    // 結果・委員会報告は、番号の行とその上下の折り返し
    const cell = (from: number, to: number) =>
      normalizeText(
        items
          .filter(
            (it) =>
              it.y >= from &&
              it.y < to &&
              Math.abs(it.x - numberLine.x) <= wrapReach &&
              markOf(it.s) === null
          )
          .sort((a, b) => a.x - b.x || a.y - b.y)
          .map((it) => it.s)
          .join("")
      ) || null;
    const result = cell(resultStart, reportStart);
    const report = cell(reportStart, tableEnd);

    const factions: FactionVote[] = headers.map((h) => ({
      abbr: h.s.trim(),
      name: legend.get(h.s.trim()) ?? h.s.trim(),
      for: 0,
      against: 0,
      absent: 0,
    }));
    for (const m of marks.filter((m) => Math.abs(m.x - rowX) <= 2)) {
      const c = nearestIndex(columns, m.y);
      if (Math.abs(columns[c] - m.y) > 4) {
        throw new Error(`○× (y=${m.y}) がどの議員の列にも合わない`);
      }
      const f = factions[factionOf[c]];
      const mark = markOf(m.s);
      if (mark === "○") f.for++;
      else if (mark === "×") f.against++;
      else if (mark === "／") f.absent++;
    }

    out.push({
      billNumber,
      motion: isAmendment ? "amendment" : "main",
      proposers,
      result,
      // 委員会報告の欄の「―」「－」などの線は、報告なし
      committeeReport:
        report && !/^[-‐‑–—―－ー]+$/.test(report) ? report : null,
      factions,
    });
  }
  return out;
}

/** 賛否一覧のページのリンクの文字「令和８年第４回定例会(12月15日議決)（PDF：133KB）」から会期の slug と日付 */
export function parseVoteLinkLabel(
  label: string
): { slug: string; month: number; day: number } | null {
  const t = label.normalize("NFKC");
  const m = t.match(
    /令和(\d+|元)年第(\d+)回(定例会|臨時会)\((\d+)月(\d+)日議決\)/
  );
  if (!m) return null;
  const year = m[1] === "元" ? 1 : Number(m[1]);
  const kind = m[3] === "臨時会" ? "r" : "";
  return {
    slug: `r${String(year).padStart(2, "0")}-${kind}${m[2]}`,
    month: Number(m[4]),
    day: Number(m[5]),
  };
}

export type VotePdfLink = {
  slug: string;
  /** 議決の日（YYYY-MM-DD） */
  date: string;
  url: string;
};

/** 賛否一覧のページから、議決の日ごとの PDF（令和2年第3回定例会から）のリンクを集める */
export function parseVoteIndex(html: string, baseUrl: string): VotePdfLink[] {
  const doc = new JSDOM(html).window.document;
  const out: VotePdfLink[] = [];
  for (const a of Array.from(doc.querySelectorAll("a[href]"))) {
    const href = a.getAttribute("href") ?? "";
    if (!/\.pdf$/i.test(href)) continue;
    const label = parseVoteLinkLabel(a.textContent ?? "");
    if (!label) continue;
    const reiwa = Number(label.slug.slice(1, 3));
    const date = `${2018 + reiwa}-${String(label.month).padStart(2, "0")}-${String(label.day).padStart(2, "0")}`;
    out.push({ slug: label.slug, date, url: new URL(href, baseUrl).href });
  }
  return out;
}
