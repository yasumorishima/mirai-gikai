import { JSDOM } from "jsdom";
import { parseSessionName, toHalfWidthDigits } from "./parse-session";

/**
 * 横浜市会「市会の日程」から会期の日付を読む。
 * 取り込むのは事実（会期の初日・最終日、本会議の日付と時刻と議事の名前）だけ。
 *
 * - 過去の定例会・臨時会日程（kako.html）：終わった会期の「（令和8年9月7日～9月25日）」
 * - 定例会・委員会の予定（nittei.html）：今の回と次の回の日ごとの予定
 */

export type SessionPeriod = {
  /** 会期の初日（YYYY-MM-DD） */
  start: string;
  /** 会期の最終日（YYYY-MM-DD） */
  end: string;
  /** past＝過去の日程のページ（確定）／schedule＝予定のページの本会議の日付から（予定） */
  source: "past" | "schedule";
};

export type Plenary = {
  /** 本会議の日（YYYY-MM-DD） */
  date: string;
  /** 「午前10時」など。同じ日の続きの本会議で時刻が書かれていなければ null */
  time: string | null;
  /** 「本会議（第1日）会期決定」など（資料のリンクの文字は外す） */
  label: string;
};

export type UpcomingSession = {
  slug: string;
  name: string;
  plenaries: Plenary[];
};

const pad = (n: number | string) => String(n).padStart(2, "0");

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** 空白（全角を含む）を 1 つにまとめて前後を落とす */
function clean(text: string): string {
  return text.replace(/[\s　]+/g, " ").trim();
}

/** 「令和5年第1回市会臨時会」の「市会」を外して会期名を読む */
function sessionNameOf(raw: string) {
  return parseSessionName(raw.replace(/回市会/, "回"));
}

/**
 * 過去の定例会・臨時会日程のページから、令和の会期の初日と最終日を読む。
 * 1 日だけの臨時会（「（令和5年6月27日）」）は初日＝最終日にする。
 */
export function parsePastPeriods(html: string): Record<string, SessionPeriod> {
  const doc = new JSDOM(html).window.document;
  const root = doc.querySelector("#tmp_contents, #main") ?? doc.body;
  const text = toHalfWidthDigits(clean(root?.textContent ?? ""));
  const re =
    /(令和(?:\d+|元)年第\d+回(?:市会)?(?:定例会|臨時会)) ?（ ?令和(\d+|元)年(\d+)月(\d+)日(?: ?[～〜~] ?(?:令和(?:\d+|元)年)?(\d+)月(\d+)日)? ?）/g;
  const out: Record<string, SessionPeriod> = {};
  for (const m of text.matchAll(re)) {
    const name = sessionNameOf(m[1]);
    if (!name) continue;
    const year = 2018 + (m[2] === "元" ? 1 : Number(m[2]));
    const sm = Number(m[3]);
    const sd = Number(m[4]);
    const em = m[5] ? Number(m[5]) : sm;
    const ed = m[6] ? Number(m[6]) : sd;
    // 年をまたぐ会期（12月～1月）は最終日を翌年にする
    const endYear = em < sm ? year + 1 : year;
    out[name.slug] = {
      start: isoDate(year, sm, sd),
      end: isoDate(endYear, em, ed),
      source: "past",
    };
  }
  return out;
}

/** 行の中の資料のリンク（「通告（PDF：127KB）」など）と、残った空のかっこを外す */
function lineText(html: string, doc: Document): string {
  const span = doc.createElement("span");
  span.innerHTML = html;
  for (const a of Array.from(span.querySelectorAll("a"))) a.remove();
  let text = clean(span.textContent ?? "");
  // 「（ ）」「（）」をなくなるまで外す（かっこが入れ子になっている）
  for (let prev = ""; prev !== text; ) {
    prev = text;
    text = text.replace(/（ ?）/g, "");
  }
  return clean(text.replace(/ ?・ ?/g, "・"));
}

/** 本会議の行なら時刻と議事の名前を返す（休憩中・終了後の委員会などは null） */
export function parsePlenaryLine(
  line: string
): { time: string | null; label: string } | null {
  const text = clean(line);
  const isPlenary = (s: string) => /^本会議(?!休憩中|終了後)/.test(s);
  if (isPlenary(text)) return { time: null, label: text };
  const m = text.match(/^(\S+) (.+)$/);
  if (m && isPlenary(m[2])) return { time: m[1], label: m[2] };
  return null;
}

/**
 * 定例会・委員会の予定のページから、会期ごとの本会議の日付を読む。
 * 見出し（h5）「令和8年第4回市会定例会日程」の下の、h6 の日付と p の行を順に読む。
 */
export function parseUpcomingSchedule(html: string): UpcomingSession[] {
  const doc = new JSDOM(html).window.document;
  const out: UpcomingSession[] = [];
  for (const h5 of Array.from(doc.querySelectorAll("h5"))) {
    const name = sessionNameOf(toHalfWidthDigits(clean(h5.textContent ?? "")));
    if (!name) continue;
    const session: UpcomingSession = {
      slug: name.slug,
      name: name.name,
      plenaries: [],
    };
    // h5 は div.h5bg > div > h5 の中にあるので、その外側の兄弟を順に見る
    let node = h5.closest(".h5bg") ?? h5;
    let date: string | null = null;
    // 年をまたぐ回（12 月に始まり 1 月にも本会議がある）は、月が戻ったら翌年にする
    let year = name.year;
    let lastMonth = 0;
    while (node.nextElementSibling) {
      node = node.nextElementSibling;
      if (node.matches("h5, .h5bg, .h3bg, .h4bg") || node.querySelector("h5")) {
        break;
      }
      if (node.tagName === "H6") {
        const d = toHalfWidthDigits(clean(node.textContent ?? "")).match(
          /(\d+)月(\d+)日/
        );
        if (d) {
          const month = Number(d[1]);
          if (month < lastMonth) year += 1;
          lastMonth = month;
          date = isoDate(year, month, Number(d[2]));
        } else {
          date = null;
        }
        continue;
      }
      if (node.tagName !== "P" || date === null) continue;
      for (const part of node.innerHTML.split(/<br\s*\/?>/i)) {
        const hit = parsePlenaryLine(lineText(part, doc));
        if (hit) session.plenaries.push({ date, ...hit });
      }
    }
    if (session.plenaries.length > 0) out.push(session);
  }
  return out;
}

/**
 * 会期の期間をまとめる。過去の日程のページにある会期はそれを使い、
 * 無いもの（今の回・次の回）は予定のページの本会議の最初と最後の日にする。
 * どちらにも無くなった会期（閉会したが過去のページにまだ載っていない）は、前回の値を残す。
 */
export function mergePeriods(
  previous: Record<string, SessionPeriod>,
  past: Record<string, SessionPeriod>,
  upcoming: UpcomingSession[]
): Record<string, SessionPeriod> {
  const merged: Record<string, SessionPeriod> = { ...previous };
  for (const s of upcoming) {
    const dates = s.plenaries.map((p) => p.date).sort();
    merged[s.slug] = {
      start: dates[0],
      end: dates[dates.length - 1],
      source: "schedule",
    };
  }
  Object.assign(merged, past);
  return Object.fromEntries(
    Object.entries(merged).sort(([a], [b]) => a.localeCompare(b))
  );
}
