import { JSDOM } from "jsdom";

/**
 * 横浜市会「賛否一覧」（kaihabetsu.html）の PDF から、会派ごとの賛否を読む（令和2年第3回定例会から）。
 *
 * PDF は本会議の議決の日ごとに 1 本。表は議員ひとりずつの列（○賛成・×反対・空欄 投票なし・／欠席・除 除斥）で、
 * 列の上に会派の略称（その会派の列のまん中）、末尾に略称の凡例（自･･･自由民主党 など）がある。
 * ここで扱う座標は、x が行（議案・上の行ほど小さい）、y が列（議員・左の列ほど小さい）。
 * PDF のページの置き方の違いは votes-pdf.ts の readPdfPages でそろえる。
 * 取り込むのは事実（番号・結果・誰が○×か）だけで、件名などの文は持たない。
 */

/** PDF の 1 つの文字列と、その位置（x＝行の向き・y＝列の向き） */
export type PdfTextItem = { s: string; x: number; y: number };

/** 斜めの線のまん中の位置。欠席の「／」が、字ではなく線で引かれた PDF がある */
export type PdfSlash = { x: number; y: number };

export type FactionVote = {
  /** 略称（PDF の列の見出し） */
  abbr: string;
  /** 凡例の名前（例「自由民主党」・1 人の会派は議員の名前） */
  name: string;
  for: number;
  against: number;
  /** 欠席（退席） */
  absent: number;
  /** 除斥（その議案に関わるため採決に加わらない） */
  excluded: number;
};

export type VoteRow = {
  /** 議案番号（NFKC で揃えたもの・例「市第47号議案」） */
  billNumber: string;
  /** main＝議案そのもの、amendment＝修正の動議、rearrangement＝予算の組み替えを求める動議 */
  motion: "main" | "amendment" | "rearrangement";
  /** 動議の提出者（例「いそべ尚哉君ほか７名」） */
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

const LEGEND_ENTRY = /^(\S)\s*(?:･{2,}|・{2,}|…+)\s*(.+)$/;
/** 1 人だけの会派の「太･･･太田 正孝」は、姓と名が別の文字のまとまりになっている。その名のほう */
const GIVEN_NAME =
  /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]{1,5}$/u;

/** 凡例「自･･･自由民主党」「維・・・日本維新の会」から 略称 → 名前 */
export function parseLegend(items: PdfTextItem[]): Map<string, string> {
  const legend = new Map<string, string>();
  for (const [i, it] of items.entries()) {
    const m = it.s.match(LEGEND_ENTRY);
    if (!m) continue;
    // 市の PDF に「憲･･･憲･･･立憲…」と略称が重なったものがあるので、重なった分を除く
    let name = m[2].trim();
    const again = new RegExp(`^${m[1]}\\s*(?:･{2,}|・{2,}|…+)\\s*`);
    while (again.test(name)) name = name.replace(again, "");
    const next = items[i + 1];
    if (
      next &&
      GIVEN_NAME.test(next.s.trim()) &&
      GIVEN_NAME.test(name) &&
      Math.abs(next.x - it.x) < 1 &&
      next.y > it.y
    ) {
      name += next.s.trim();
    }
    legend.set(m[1], name);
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
  const out = Array(n).fill(-1);
  let i = n;
  let worst = 0;
  for (let j = k; j >= 1; j--) {
    const s = from[j][i];
    for (let c = s; c < i; c++) out[c] = j - 1;
    worst = Math.max(
      worst,
      Math.abs((columns[s] + columns[i - 1]) / 2 - headers[j - 1])
    );
    i = s;
  }
  // 1 会派でも大きくずれていたら、略称の取りこぼしなどで列の割り当てが違っている
  if (worst > 3) {
    throw new Error(
      `会派の見出しと議員の列が合わない（いちばん大きいずれ ${worst.toFixed(1)}）`
    );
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
  // 見出しは議員の列より左にある（議員の名前の「結城」などの字と取り違えない）
  const marks = items.filter((it) => markOf(it.s) !== null);
  const firstColumn = marks.length
    ? Math.min(...marks.map((m) => m.y))
    : Number.POSITIVE_INFINITY;
  const find = (re: RegExp) =>
    items
      .filter((it) => it.y < firstColumn - 5 && re.test(normalizeText(it.s)))
      .sort((a, b) => a.x - b.x)[0];
  const result = find(/^結(果)?$/);
  const report = find(/^委員会報告$/);
  return result && report ? { resultY: result.y, reportY: report.y } : null;
}

/** 表の形（見出しの位置・会派の略称・議員の列）。続きのページで使い回す */
export type PageLayout = {
  headings: ColumnHeadings;
  headers: { abbr: string; y: number }[];
  columns: number[];
  /** 列ごとの議員の名前（議長の列を見分けるため。データには出さない） */
  members: string[];
  factionOf: number[];
};

/**
 * 会派の略称と議員の列を読む。略称が無いページ（続きのページ）は null、
 * 会派ごとに 1 列の古い形（令和2年第3回より前・議員の数が分からない）は "old-format"。
 */
function readLayout(
  items: PdfTextItem[],
  legend: Map<string, string>,
  firstColumn: number,
  firstRow: number,
  headings: ColumnHeadings
): PageLayout | null | "old-format" {
  // 会派の略称：凡例にある 1 字で、議員の列の範囲にあり、議案の行より上。
  // 議員の名前にも同じ字（「白井」の「井」など）があるので、いちばん上の行（x が最も小さい）だけを取る
  const candidates = items.filter(
    (it) =>
      legend.has(it.s.trim()) && it.y >= firstColumn - 5 && it.x < firstRow - 30
  );
  if (candidates.length === 0) return null;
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
  if (columns.length <= headers.length) return "old-format";
  const factionOf = assignColumnsToFactions(
    columns,
    headers.map((h) => h.y)
  );

  return {
    headings,
    headers: headers.map((h) => ({ abbr: h.s.trim(), y: h.y })),
    columns,
    members: columns.map((y) =>
      normalizeText(
        nameItems
          .filter((it) => Math.abs(it.y - y) <= 3)
          .sort((a, b) => a.x - b.x)
          .map((it) => it.s)
          .join("")
      )
    ),
    factionOf,
  };
}

/**
 * 1 ページを読む。legend は PDF 全体の凡例（凡例は最後のページにだけあることがある）。
 * previous は前のページの表の形。続きのページには見出しも会派の略称も議員の名前も無いことがあるので、そのときに使う。
 * lines は線で引かれた「／」と、その日の議長の名前（議長の列の斜線は欠席ではないので数えない）。
 */
export function parseVotePage(
  items: PdfTextItem[],
  legend: Map<string, string>,
  previous: PageLayout | null = null,
  lines: { slashes: PdfSlash[]; chair?: string } = { slashes: [] }
): { rows: VoteRow[]; layout: PageLayout | null } {
  const marks = items.filter((it) => markOf(it.s) !== null);
  if (marks.length === 0) return { rows: [], layout: previous };
  const firstColumn = Math.min(...marks.map((m) => m.y));
  const firstRow = Math.min(...marks.map((m) => m.x));

  // 「結果」「委員会報告」の見出しの位置で、件名・結果・委員会報告の列を分ける
  // （結果が「附帯意見を付／し原案可決」と 2 行に折り返すこともあるので、字ではなく位置で読む）。
  // 2 ページ目に見出しが無い PDF もあるので、そのときは前のページの位置を使う
  const headings = findColumnHeadings(items) ?? previous?.headings;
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

  const layout = readLayout(items, legend, firstColumn, firstRow, headings);
  if (layout === "old-format") return { rows: [], layout: previous };
  const { headers, columns, members, factionOf } = layout ?? previous ?? {};
  if (!headers || !columns || !members || !factionOf) {
    throw new Error("会派の略称と議員の列が見つからない（前のページにも無い）");
  }

  const rows = cluster(
    marks.map((m) => m.x),
    2
  );
  const chairColumn = lines.chair ? members.indexOf(lines.chair) : -1;
  if (lines.chair && chairColumn < 0) {
    throw new Error(`議長（${lines.chair}）の列が見つからない`);
  }
  // 斜線のある欄（行ごとの列の番号）。1 つの欄に線が 2 本重なっていることがある
  const slashed = rows.map(() => new Set<number>());
  // 列の位置は字の左端なので、欄のまん中を通る斜線とは少しずれる。列の幅の半分までは同じ欄とみなす
  const halfColumn =
    ((columns.at(-1) as number) - columns[0]) / (columns.length - 1) / 2;
  for (const { x, y } of lines.slashes) {
    const r = nearestIndex(rows, x);
    const c = nearestIndex(columns, y);
    // 表の外の線は読まない
    if (
      Math.abs(rows[r] - x) > rowReach ||
      Math.abs(columns[c] - y) > halfColumn
    ) {
      continue;
    }
    if (c !== chairColumn) slashed[r].add(c);
  }

  const out: VoteRow[] = [];
  for (const [rowIndex, rowX] of rows.entries()) {
    // 行の左側の文字（番号と件名）
    const left = items.filter(
      (it) =>
        it.y < resultStart &&
        Math.abs(it.x - rowX) <= rowReach &&
        markOf(it.s) === null
    );
    // 番号は「市第 128 号議案」と空白が入ったり「請願第」「５」「号」と分かれたりするので、
    // 同じ高さの文字を左からつないでから読む
    const textLines = cluster(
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
    // 番号は印の行と同じ高さ（ずれは 3 ほど）。行の間隔が狭い表で隣の行の番号を取らないよう、近くだけを見る
    const numberLine = textLines
      .filter(
        (l) =>
          Math.abs(l.x - rowX) <= wrapReach &&
          LINE_STARTS_WITH_NUMBER.test(l.text)
      )
      .sort((a, b) => Math.abs(a.x - rowX) - Math.abs(b.x - rowX))[0];
    if (!numberLine) {
      // 議長の辞職の許可・市長の退職の同意・議員派遣など、番号の欄が「―」か空の行は議案ではないので読まない。
      // それ以外で番号が読めないときは、読み違いなので止める
      const nearby = textLines.filter((l) => Math.abs(l.x - rowX) <= wrapReach);
      const nearbyText = nearby.map((l) => l.text).join("");
      const dashInNumberColumn = /^[-‐‑–—―－ー]/.test(
        normalizeText(
          left
            .filter((it) => Math.abs(it.x - rowX) <= wrapReach)
            .sort((a, b) => a.y - b.y)[0]?.s ?? ""
        )
      );
      if (
        !/第|号/.test(nearbyText) &&
        (dashInNumberColumn || /(辞職|退職|議員派遣)/.test(nearbyText))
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
    const text = textLines
      .filter((l) => Math.abs(l.x - numberLine.x) <= wrapReach)
      .map((l) => l.text)
      .join("");
    const motion = motionOf(text);
    const proposers =
      motion === "main"
        ? null
        : (text.match(/提出者[:：](.+?)[)）]/)?.[1] ?? null);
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
      abbr: h.abbr,
      name: legend.get(h.abbr) ?? h.abbr,
      for: 0,
      against: 0,
      absent: 0,
      excluded: 0,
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
      else if (mark === "除") f.excluded++;
      slashed[rowIndex].delete(c);
    }
    for (const c of slashed[rowIndex]) factions[factionOf[c]].absent++;

    out.push({
      billNumber,
      motion,
      proposers,
      result,
      // 委員会報告の欄の「―」「－」などの線は、報告なし
      committeeReport:
        report && !/^[-‐‑–—―－ー]+$/.test(report) ? report : null,
      factions,
    });
  }
  return {
    rows: out,
    layout: { headings, headers, columns, members, factionOf },
  };
}

/** 件名から、議案そのものか動議か。知らない種類の動議は、取り違えないよう止める */
export function motionOf(title: string): VoteRow["motion"] {
  if (/修正の動議/.test(title)) return "amendment";
  if (/組み?替えを求める動議/.test(title)) return "rearrangement";
  if (/動議/.test(title)) throw new Error(`知らない種類の動議: ${title}`);
  return "main";
}

/** PDF の 1 行目の「令和２年12月17日 本会議 議決結果」から議決の日（YYYY-MM-DD） */
export function parseVoteDate(items: PdfTextItem[]): string | null {
  for (const it of items) {
    const m = normalizeText(it.s).match(/^令和(\d+|元)年(\d+)月(\d+)日/);
    if (m) {
      const year = 2018 + (m[1] === "元" ? 1 : Number(m[1]));
      return `${year}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    }
  }
  return null;
}

/**
 * 賛否一覧のページのリンクの文字「令和８年第４回定例会(12月15日議決)（PDF：133KB）」から会期の slug と日付。
 * 1 日だけの臨時会は「令和４年第１回臨時会（PDF：204KB）」と日付が無い（month・day は null）
 */
export function parseVoteLinkLabel(
  label: string
): { slug: string; month: number | null; day: number | null } | null {
  const t = label.normalize("NFKC");
  const m = t.match(
    /令和(\d+|元)年第(\d+)回(定例会|臨時会)(?:\((\d+)月(\d+)日議決\))?/
  );
  if (!m) return null;
  const year = m[1] === "元" ? 1 : Number(m[1]);
  const slug = `r${String(year).padStart(2, "0")}-${m[3] === "臨時会" ? "r" : ""}${m[2]}`;
  if (m[4]) return { slug, month: Number(m[4]), day: Number(m[5]) };
  // 日付の無いリンクは、会期ごとの古い形の PDF（令和2年第3回より前）か、1 日だけの臨時会。
  // 令和3年からの臨時会だけを読む（令和2年の臨時会は古い形）
  if (m[3] === "臨時会" && year >= 3) return { slug, month: null, day: null };
  return null;
}

export type VotePdfLink = {
  slug: string;
  /** 議決の日（YYYY-MM-DD）。リンクに日付が無いときは null（PDF の 1 行目から読む） */
  date: string | null;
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
    const date =
      label.month === null || label.day === null
        ? null
        : `${2018 + reiwa}-${String(label.month).padStart(2, "0")}-${String(label.day).padStart(2, "0")}`;
    out.push({ slug: label.slug, date, url: new URL(href, baseUrl).href });
  }
  return out;
}
