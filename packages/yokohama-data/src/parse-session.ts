import { JSDOM } from "jsdom";
import type {
  Amendment,
  BillKind,
  ContentCache,
  ParsedSessionPage,
  ScrapedBill,
} from "./types";

/** 全角数字を半角に */
export function toHalfWidthDigits(text: string): string {
  return text.replace(/[０-９]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0xfee0)
  );
}

/** 空白（全角を含む）を 1 つにまとめて前後を落とす */
function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/[\s　]+/g, " ").trim();
}

export type SessionName = { name: string; slug: string; year: number };

/**
 * 「令和8年第3回定例会」「令和5年第1回臨時会」から会期名・スラッグ・西暦を作る。
 * 令和以外（平成）は扱わない（null）。
 */
export function parseSessionName(raw: string): SessionName | null {
  const text = toHalfWidthDigits(raw);
  const m = text.match(/令和(\d+|元)年第(\d+)回(定例会|臨時会)/);
  if (!m) return null;
  const reiwa = m[1] === "元" ? 1 : Number(m[1]);
  const number = Number(m[2]);
  const isSpecial = m[3] === "臨時会";
  const yy = String(reiwa).padStart(2, "0");
  return {
    name: `令和${m[1]}年第${number}回${m[3]}`,
    slug: isSpecial ? `r${yy}-r${number}` : `r${yy}-${number}`,
    year: 2018 + reiwa,
  };
}

/** 「9月9日提出（一般議案）」→ 日付と区分 */
export function parseSubmissionLabel(
  label: string,
  year: number
): { submittedOn: string | null; billType: string | null } {
  const text = toHalfWidthDigits(clean(label));
  const date = text.match(/(\d{1,2})月(\d{1,2})日/);
  const type = text.match(/（([^）]+)）/);
  return {
    submittedOn: date
      ? `${year}-${date[1].padStart(2, "0")}-${date[2].padStart(2, "0")}`
      : null,
    billType: type ? type[1] : null,
  };
}

function stripPrefix(text: string, prefixes: string[]): string {
  for (const p of prefixes) {
    if (text.startsWith(p)) return text.slice(p.length).trim();
  }
  return text;
}

/** 「市報第9号（PDF：229KB）」の括弧書きを落とす */
function stripFileNote(text: string): string {
  return text.replace(/（(PDF|ＰＤＦ|Word|Excel)[：:][^）]*）/gi, "").trim();
}

/** 「決算市第 5 号」「市第１号議案（PDF：1KB）」の揺れをそろえる（半角数字・空白なし） */
export function normalizeBillNumber(text: string): string {
  return toHalfWidthDigits(stripFileNote(text))
    .replace(/※.*$/, "") // 「市第1号議案※内容の一部訂正」の注記を落とす
    .replace(/[\s　]/g, "");
}

/** 請願の番号か（「請願第7号」「令和6年度請願第24号」） */
export function isPetitionNumber(number: string): boolean {
  return /請願第\d+号$/.test(number);
}

const CARRIED_OVER = "前の会期からの継続";

/** 「令和6年度請願第24号」のように前の年度の番号のまま載っているもの（このページの日付は提出日ではない） */
export function isCarriedOverNumber(number: string): boolean {
  return /年度請願第\d+号$/.test(number);
}

/** 請願の提出者の区分。前の会期から継続しているものはそれと分かるようにする */
export function petitionSubmitter(
  number: string,
  contextSubmitter: string | null
): string {
  if (isCarriedOverNumber(number) || contextSubmitter === CARRIED_OVER) {
    return CARRIED_OVER;
  }
  return "請願";
}

/** 要素の文を行ごとに取り出す（<br>・li・p で改行） */
function linesOf(el: Element | undefined): string[] {
  if (!el) return [];
  const out: string[] = [];
  let buf = "";
  const flush = () => {
    const line = clean(buf);
    if (line !== "") out.push(line);
    buf = "";
  };
  const visit = (node: Node) => {
    if (node.nodeType === 3) {
      buf += node.textContent ?? "";
      return;
    }
    const name = node.nodeName;
    if (name === "BR") {
      flush();
      return;
    }
    const block =
      name === "P" || name === "LI" || name === "DIV" || name === "UL";
    if (block) flush();
    for (const child of Array.from(node.childNodes)) visit(child);
    if (block) flush();
  };
  visit(el);
  flush();
  return out;
}

type GridCell = { el: Element; isHeader: boolean };

/** rowspan・colspan を展開して、行ごとに同じ列数の表にする */
function expandTable(table: Element): GridCell[][] {
  const grid: GridCell[][] = [];
  const rows = Array.from(table.querySelectorAll("tr")).filter(
    (tr) => tr.closest("table") === table
  );
  rows.forEach((tr, r) => {
    grid[r] ??= [];
    let c = 0;
    for (const cell of Array.from(tr.children)) {
      const tag = cell.tagName.toLowerCase();
      if (tag !== "td" && tag !== "th") continue;
      while (grid[r][c]) c++;
      const rowspan = Math.max(1, Number(cell.getAttribute("rowspan")) || 1);
      const colspan = Math.max(1, Number(cell.getAttribute("colspan")) || 1);
      for (let dr = 0; dr < rowspan; dr++) {
        grid[r + dr] ??= [];
        for (let dc = 0; dc < colspan; dc++) {
          grid[r + dr][c + dc] = { el: cell, isHeader: tag === "th" };
        }
      }
      c += colspan;
    }
  });
  return grid.slice(0, rows.length);
}

export type TableContext = {
  submitter: string;
  submittedOn: string | null;
  billType: string | null;
};

/**
 * 表の見出し（caption）から提出者・提出日・区分を読む。
 *   「市長提出議案（5月20日提出）」「議員提出議案(2月21日)」「請願（9月9日委員会付託）」
 *   「決算議案（9月9日提出）」「新年度分議案（予算関係議案）」（直前の表の提出者を引き継ぐ）
 * 読めない見出しは null（呼び出し側で止める）。
 */
export function parseTableCaption(
  caption: string,
  year: number,
  prev: TableContext | null
): TableContext | null {
  const text = toHalfWidthDigits(clean(caption))
    .replace(/\(/g, "（")
    .replace(/\)/g, "）");
  const head = text.match(
    /^(市長職務代理者提出議案|市長提出議案|議員提出議案|請願|決算議案)/
  );
  if (head) {
    const after = text.slice(head[0].length);
    const paren = after.match(/^（([^）]*)）\s*(.*)$/);
    const inside = paren ? paren[1] : "";
    const rest = paren ? paren[2].trim() : after.trim();
    const date = inside.includes("付託")
      ? null
      : parseSubmissionLabel(inside, year).submittedOn;
    const isSettlement = head[1] === "決算議案";
    return {
      submitter: isSettlement ? "市長提出議案" : head[1],
      submittedOn: date,
      billType: isSettlement ? "決算議案" : rest === "" ? null : rest,
    };
  }
  // 前の会期から継続審査になった議案・請願（提出者と提出日はこのページに無い）
  if (/^第\d+回(定例会|臨時会)継続/.test(text)) {
    return { submitter: CARRIED_OVER, submittedOn: null, billType: null };
  }
  if (!prev) return null;
  if (text === "") return prev;
  if (/議案/.test(text)) return { ...prev, billType: text };
  return null;
}

/**
 * 1 つの会期ページ（例: gianR08-3.html）を読む。
 *
 * ページは見出しの並びでできている：
 *   h2 提出者（市長提出議案・議員提出議案・請願）
 *   枠線の div の strong「9月9日提出（一般議案）」
 *   h3 分類（条例の制定 など）
 *   h4「議案名：」/「件名：」 → h5「議案番号：」/「請願番号：」（PDF のリンク）
 *   h6「内容：」に続く p … → h6「結果：」
 */
export function parseSessionPage(
  html: string,
  sourceUrl: string
): ParsedSessionPage {
  const dom = new JSDOM(html, { url: sourceUrl });
  const doc = dom.window.document;
  const title = clean(doc.querySelector("h1")?.textContent ?? doc.title);
  const sessionName = parseSessionName(title);
  if (!sessionName) {
    throw new Error(`会期名を読み取れません: ${title} (${sourceUrl})`);
  }

  const bills: ScrapedBill[] = [];
  const content: ContentCache = {};
  const seen = new Set<string>();

  let submitter: string | null = null;
  let submittedOn: string | null = null;
  let billType: string | null = null;
  let category: string | null = null;
  let current: ScrapedBill | null = null;
  let contentParts: string[] | null = null;
  // 「内容：」から「結果：」までの p だけを集める
  let collecting = false;
  let resultSeen = false;
  let amendment: Amendment | null = null;

  const pushBill = (bill: ScrapedBill, lines: string[] | null) => {
    if (!bill.billNumber) {
      throw new Error(`議案番号がありません: ${bill.name} (${sourceUrl})`);
    }
    bill.key = `${sessionName.slug}:${bill.billNumber}`;
    if (seen.has(bill.key)) {
      throw new Error(`議案番号が重複しています: ${bill.key}`);
    }
    seen.add(bill.key);
    if (lines && lines.length > 0) {
      content[bill.key] = lines.join("\n");
    }
    bills.push(bill);
  };

  // 令和 6 年第 2 回定例会より前のページは表で書かれている
  let tableContext: {
    submitter: string;
    submittedOn: string | null;
    billType: string | null;
  } | null = null;
  const parseTable = (table: Element) => {
    const grid = expandTable(table);
    const headerIndex = grid.findIndex((row) => row.some((c) => c.isHeader));
    if (headerIndex < 0) return;
    const header = Array.from(grid[headerIndex], (c) =>
      c ? clean(c.el.textContent) : ""
    );
    const col = {
      number: header.findIndex((h) => h.includes("番号")),
      name: header.findIndex((h) => h.includes("議案名") || h.includes("件名")),
      content: header.findIndex(
        (h) => h.startsWith("内容") || h.startsWith("要旨")
      ),
      result: header.findIndex((h) => h.startsWith("結果")),
    };
    // 目次の表など、議案の表でないものは読まない
    if (col.number < 0 || col.name < 0 || col.result < 0) return;
    const categoryCol = header.findIndex(
      (_, i) => i < col.number && !Object.values(col).includes(i)
    );

    const caption = clean(table.querySelector("caption")?.textContent);
    const ctx = parseTableCaption(caption, sessionName.year, tableContext);
    if (!ctx) {
      throw new Error(
        `表の見出しを読み取れません: 「${caption}」 (${sourceUrl})`
      );
    }
    tableContext = ctx;

    let prevNumberCell: Element | undefined;
    for (const row of grid.slice(headerIndex + 1)) {
      if (row.every((c) => c.isHeader)) continue;
      const cellAt = (i: number) => (i >= 0 ? row[i]?.el : undefined);
      const numberCell = cellAt(col.number);
      // 番号の欄が rowspan で下の空行に伸びているだけの行は、同じ議案なので読まない
      if (numberCell && numberCell === prevNumberCell) continue;
      prevNumberCell = numberCell;
      const nameCell = cellAt(col.name);
      const number = normalizeBillNumber(clean(numberCell?.textContent));
      const name = clean(nameCell?.textContent);
      if (number === "" && name === "") continue;
      const isPetition = isPetitionNumber(number);
      const resultCell = cellAt(col.result);
      const result = stripFileNote(clean(resultCell?.textContent));
      const link =
        numberCell?.querySelector("a")?.getAttribute("href") ??
        nameCell?.querySelector("a")?.getAttribute("href") ??
        null;
      pushBill(
        {
          key: "",
          billNumber: number,
          name,
          kind: isPetition ? "petition" : "bill",
          submitter: isPetition
            ? petitionSubmitter(number, ctx.submitter)
            : ctx.submitter,
          submittedOn: isCarriedOverNumber(number) ? null : ctx.submittedOn,
          billType: isPetition ? null : ctx.billType,
          category: isPetition
            ? "請願"
            : clean(cellAt(categoryCol)?.textContent),
          pdfUrl: absolute(link),
          result: result === "" ? null : result,
          resultDocUrl: absolute(
            resultCell?.querySelector("a")?.getAttribute("href") ?? null
          ),
          amendments: [],
        },
        col.content >= 0 ? linesOf(cellAt(col.content)) : null
      );
    }
  };

  const finish = () => {
    if (!current) return;
    pushBill(current, contentParts);
    current = null;
    contentParts = null;
    collecting = false;
    resultSeen = false;
    amendment = null;
  };

  const absolute = (href: string | null): string | null =>
    href ? new URL(href, sourceUrl).toString() : null;

  // 文書順にたどる（表の中は parseTable が読むので、表の中の要素は飛ばす）
  const elements = Array.from(
    doc.body.querySelectorAll("h2,h3,h4,h5,h6,p,strong,table")
  ).filter((el) => !el.parentElement?.closest("table"));
  for (const el of elements) {
    const tag = el.tagName.toLowerCase();
    const text = clean(el.textContent);

    if (tag === "table") {
      finish();
      parseTable(el);
      continue;
    }
    if (tag === "h2" || tag === "h3") {
      // 表の形のページでは、見出しの提出者と日付を次の表へ引き継ぐ
      const fromHeading = parseTableCaption(text, sessionName.year, null);
      if (fromHeading) tableContext = fromHeading;
    }

    if (tag === "h2") {
      finish();
      submitter = /提出議案|請願/.test(text) ? text : null;
      submittedOn = null;
      billType = null;
      category = null;
      continue;
    }
    if (!submitter) continue;

    // 本文（p）の中の strong は日付の見出しではない
    if (
      tag === "strong" &&
      !el.closest("p") &&
      /\d+\s*月\s*\d+\s*日\s*提出/.test(toHalfWidthDigits(text))
    ) {
      finish();
      const sessionYear = sessionName.year;
      ({ submittedOn, billType } = parseSubmissionLabel(text, sessionYear));
      continue;
    }
    if (tag === "h3") {
      finish();
      category = text;
      continue;
    }
    if (tag === "h4") {
      // 中身が空の見出し（ページの飾り）は読み飛ばす
      if (text === "") continue;
      finish();
      const kind: BillKind = submitter.includes("請願") ? "petition" : "bill";
      current = {
        key: "",
        billNumber: "",
        name: stripPrefix(text, ["議案名：", "件名：", "議案名:", "件名:"]),
        kind,
        submitter,
        submittedOn,
        billType: kind === "petition" ? null : billType,
        category: category ?? "",
        pdfUrl: null,
        result: null,
        resultDocUrl: null,
        amendments: [],
      };
      continue;
    }
    if (!current) continue;

    if (tag === "h5") {
      // 「5月15日提出」の見出しが h5 に入っていることがある（中の strong を日付として読む）
      if (/^\d+月\d+日提出/.test(toHalfWidthDigits(text))) {
        finish();
        continue;
      }
      if (!/^(議案|請願)番号[：:]/.test(text)) {
        throw new Error(`知らない見出しです: ${text} (${current.name})`);
      }
      const bill: ScrapedBill = current;
      bill.billNumber = normalizeBillNumber(
        stripPrefix(text, [
          "議案番号：",
          "請願番号：",
          "議案番号:",
          "請願番号:",
        ])
      );
      bill.pdfUrl = absolute(
        el.querySelector("a")?.getAttribute("href") ?? null
      );
      // 令和6年第4回〜令和7年第4回は請願が「市長提出議案」の見出しの下にある＝番号で決める
      if (isPetitionNumber(bill.billNumber)) {
        bill.kind = "petition";
        bill.submitter = petitionSubmitter(bill.billNumber, null);
        if (isCarriedOverNumber(bill.billNumber)) bill.submittedOn = null;
        bill.billType = null;
        bill.category = "請願";
      }
      continue;
    }
    if (tag === "h6") {
      const bill: ScrapedBill = current;
      if (text.startsWith("内容")) {
        contentParts = [];
        collecting = true;
        amendment = null;
        continue;
      }
      if (text.startsWith("修正")) {
        // 議案への修正の動議（議案の結果とは別に、動議ごとの結果が付く）
        amendment = { pdfUrl: null, proposers: null, result: null };
        bill.amendments.push(amendment);
        collecting = false;
        continue;
      }
      if (text.startsWith("結果")) {
        const raw = stripFileNote(stripPrefix(text, ["結果：", "結果:"]));
        const result = raw === "" ? null : raw;
        const docUrl = absolute(
          el.querySelector("a")?.getAttribute("href") ?? null
        );
        if (amendment) {
          amendment.result = result;
        } else if (resultSeen) {
          throw new Error(`結果が 2 つあります: ${bill.name} (${sourceUrl})`);
        } else {
          bill.result = result;
          bill.resultDocUrl = docUrl;
          resultSeen = true;
        }
        collecting = false;
        continue;
      }
      // 知らない見出しは読み違えの元なので止める（ページの書き方が変わったら直す）
      throw new Error(`知らない見出しです: ${text} (${bill.name})`);
    }
    if (tag === "p" && amendment) {
      const a = amendment;
      a.pdfUrl ??= absolute(
        el.querySelector("a")?.getAttribute("href") ?? null
      );
      const proposers = text.match(/（提出者[：:]([^）]+)）/);
      if (proposers) a.proposers = proposers[1].trim();
      continue;
    }
    if (tag === "p" && collecting && contentParts) {
      contentParts.push(...linesOf(el));
    }
  }
  finish();

  dom.window.close();
  return {
    session: {
      slug: sessionName.slug,
      name: sessionName.name,
      year: sessionName.year,
      sourceUrl,
      bills,
    },
    content,
  };
}

/** 会期一覧ページ（/shikai/kiroku/kekka/）から各会期ページの URL を取り出す */
export function parseSessionIndex(
  html: string,
  indexUrl: string
): { url: string; name: SessionName }[] {
  const dom = new JSDOM(html, { url: indexUrl });
  const found = new Map<string, { url: string; name: SessionName }>();
  for (const a of Array.from(dom.window.document.querySelectorAll("a"))) {
    const label = clean(a.textContent);
    if (!label.startsWith("議案一覧")) continue;
    const name = parseSessionName(label);
    const href = a.getAttribute("href");
    if (!name || !href) continue;
    if (!found.has(name.slug)) {
      found.set(name.slug, { url: new URL(href, indexUrl).toString(), name });
    }
  }
  dom.window.close();
  return Array.from(found.values());
}

/**
 * 結果の表記を bills.status に対応させる。
 * テンプレートの列挙型に「撤回」は無いので、撤回は rejected にして status_note に原文を残す。
 */
export function mapResultToStatus(
  result: string | null
):
  | "submitted"
  | "in_committee"
  | "approved"
  | "rejected"
  | "adopted"
  | "partially_adopted"
  | "reported" {
  if (!result) return "submitted";
  if (result.includes("継続")) return "in_committee";
  if (result.includes("趣旨採択") || result.includes("一部採択")) {
    return "partially_adopted";
  }
  // 専決処分報告・繰越計算書等報告などの「了承」（サイトでは「了承」と表示される）
  if (result.includes("了承")) return "reported";
  // 撤回・取り下げは列挙型に無いので rejected にする（status_note に原文を残す）
  if (/不採択|否決|不認定|不承認|不同意|撤回|取り下げ|取下げ/.test(result)) {
    return "rejected";
  }
  if (result.includes("採択")) return "adopted";
  if (/可決|認定|同意|承認|追認|答申/.test(result)) return "approved";
  throw new Error(`結果の表記を読み取れません: ${result}`);
}
