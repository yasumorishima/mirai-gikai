/**
 * 議案ごとに、つくる・変える・なくす条例の名前を、市の議案の PDF からまとめる。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-ordinance-changes
 *
 * 書き出し先：data/yokohama/ordinance-changes.json（サイトの「条例」と「同じ条例のほかの議案」の元）。
 * 「○○条例等の一部改正」「関係条例の整備」のような議案は、名前からは、どの条例が変わるか分からない。
 * PDF には、どの条例にも「○○条例（平成…年…月横浜市条例第…号）の一部を次のように改正する。」と書かれている。
 * まだ読んでいない議案の PDF だけを取りに行く。
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { repoRoot } from "./bill-starts";
import { readSessions, resolveBillRows, uuidV5 } from "./build-sync";
import { ORDINANCE_CHANGES_BY_HAND } from "./ordinance-changes-by-hand";
import type { ScrapedSession } from "./types";

export type OrdinanceChange = {
  /** 条例の名前（全角・半角は NFKC でそろえる） */
  name: string;
  action: "変える" | "全部を作り直す" | "なくす";
  /** この議案で名前も変わるときの、新しい名前 */
  newName?: string;
};

export type OrdinanceChangeBill = {
  billId: string;
  /** 議案の番号（会期と番号） */
  key: string;
  changes: OrdinanceChange[];
  /** 文字が読めなかった議案。次に動いたときに、また読む */
  unread?: true;
};

const ACTIONS = {
  の一部を: "変える",
  の全部を: "全部を作り直す",
  は廃止: "なくす",
} as const;

/** 「○○条例（平成12年3月横浜市条例第27号）の一部を」（かっこの中に、さらにかっこがあることもある） */
const CHANGE =
  /([^。「」]{2,400}?条例)\((?:明治|大正|昭和|平成|令和)[^()]{1,30}?条例第[^()]{1,8}号(?:[^()]|\([^()]*\))*\)(の一部を|の全部を|は、?廃止)/g;

/** 条例を変えるための条例。その名前だけでは、何のきまりか分からないので載せない */
const AMENDING =
  /(?:(?:改正|廃止)する(?:等の)?|条例の整備(?:等)?に関する)条例$/;

/** 「次に掲げる条例の規定中「A」を「B」に改める。」「次に掲げる条例は、廃止する。」と、そのあとに並ぶ条例 */
const LISTED = /次に掲げる条例(の規定中|の一部を|は、?廃止)/g;
const LISTED_ITEM =
  /^[^(]*?\(\d+\)([^。「」()]{2,200}?条例)\((?:明治|大正|昭和|平成|令和)[^()]{1,30}?条例第[^()]{1,8}号\)/;

/** この行のあとに、条例の新しい名前がある */
const RENAME = "題名を次のように改める。";

/** 正式な名前でなく「以下「○○条例」という」と決めた短い名前で書いてあるもの。前の変え方と同じ条例のこともある */
const SHORT_NAMED = /([^。「」()]{2,200}?条例)の[一全]部を次のように改正する/g;

/** 日本語の文書に出てこない文字（チベット文字など）。文字の対応が壊れている PDF に出る */
const BROKEN = /[\u0F00-\u1DFF]/;

/** ページの下の数字と、上の「市第13号」 */
const PAGE_MARK = /^(?:-?\d{1,4}-?|[市議水交病]{1,2}(?:報|議)?第\d{1,3}号)$/;

/** 条例の名前のすぐ前にある、題・見出し・公布の番号。どれも行の終わりにある */
const BEFORE_NAME =
  /(?:(?:改正|廃止)する(?:等の)?条例|\)|附則|横浜市条例(?:第\d+号|\(番号\)))$/;

/** 行の初めの「第1条」「2」 */
const NUMBER = /^(?:第\d+条|\d+)(?=\p{sc=Han})/u;

/** 見つけた文字の並びから、条例の名前だけを取り出す。lines は、その中の行の切れ目で分けたもの */
function ordinanceName(lines: readonly string[], whole: boolean): string {
  let from = 0;
  for (let i = 0; i < lines.length; i++) {
    const before = lines.slice(from, i).join("");
    // 全部を作り直すときは、すぐ前の題が、新しい条例の名前そのもの
    const titled = BEFORE_NAME.test(before) || (whole && /条例$/.test(before));
    if (i > 0 && (NUMBER.test(lines[i]) || titled)) from = i;
  }
  return lines.slice(from).join("").replace(NUMBER, "");
}

/** 全部を作り直すとき、もとの名前のすぐ前にある新しい題（横浜市条例（番号）の次の行から） */
function titleBefore(lines: readonly string[], name: string): string {
  const text = lines.join("");
  const at = text.lastIndexOf(name);
  const title =
    text
      .slice(0, at)
      .split(/横浜市条例\(番号\)/)
      .pop() ?? "";
  return /^[^。()]+条例$/.test(title) ? title : name;
}

/** 行の初めから、「条例」で終わる行までをつないだもの（条例の名前だけが書かれた所） */
function nameFrom(lines: readonly string[]): string | undefined {
  const end = lines.slice(0, 5).findIndex((line) => line.endsWith("条例"));
  return end < 0 ? undefined : lines.slice(0, end + 1).join("");
}

/** PDF の行から、変える条例を読む（書かれている順・同じ条例は 1 つ） */
export function readChanges(rawLines: readonly string[]): OrdinanceChange[] {
  const lines = rawLines
    .map((line) => line.normalize("NFKC").replace(/\s/g, ""))
    .filter((line) => line && !PAGE_MARK.test(line));
  const text = lines.join("");
  // 「参考」の所だけ読める PDF もあるので、「条例」があるだけでは読めたことにしない
  if (!text.includes("条例") || BROKEN.test(text)) {
    throw new Error("文字が読めません");
  }
  const starts: number[] = [];
  let at = 0;
  for (const line of lines) {
    starts.push(at);
    at += line.length;
  }
  const changes = new Map<string, OrdinanceChange>();
  /** 名前と、その場所（新しい名前が、どの条例のものかを知るため） */
  const places: { name: string; index: number }[] = [];
  for (const { 1: found, 2: end, index } of text.matchAll(CHANGE)) {
    // 改める文の「」の中で引いている条例は、変わる条例ではない
    if (text[index - 1] === "「") continue;
    const cuts = starts.filter((s) => s > index && s < index + found.length);
    const verb = end.replace("、", "") as keyof typeof ACTIONS;
    const name = ordinanceName(
      [index, ...cuts].map((s, i) =>
        text.slice(s, cuts[i] ?? index + found.length)
      ),
      verb === "の全部を"
    );
    if (AMENDING.test(name)) continue;
    places.push({ name, index });
    // 2 回に分けて変える条例（始まる日が違うとき）は、初めのものだけ
    if (changes.has(name)) continue;
    const change: OrdinanceChange = { name, action: ACTIONS[verb] };
    if (verb === "の全部を") {
      const title = titleBefore([text.slice(0, index + found.length)], name);
      if (title !== name) change.newName = title;
    }
    changes.set(name, change);
  }
  lines.forEach((line, i) => {
    if (line !== RENAME) return;
    const place = places.filter((p) => p.index < starts[i]).pop();
    const change = place && changes.get(place.name);
    const newName = nameFrom(lines.slice(i + 1));
    if (!change || !newName) throw new Error("新しい名前が読めません");
    change.newName = newName;
  });
  for (const { 1: found, index } of text.matchAll(SHORT_NAMED)) {
    if (text[index - 1] === "「" || AMENDING.test(found)) continue;
    if (![...changes.keys()].some((name) => found.endsWith(name))) {
      throw new Error(`短い名前なので、どの条例か分かりません（${found}）`);
    }
  }
  for (const { 0: head, 1: verb, index } of text.matchAll(LISTED)) {
    // 文の終わりの「。」のあとから、(1)(2)…と続くあいだだけ読む
    let rest = text.slice(text.indexOf("。", index + head.length) + 1);
    for (;;) {
      const item = LISTED_ITEM.exec(rest);
      if (!item || item.index > 0) break;
      const name = item[1];
      const action = verb.startsWith("は") ? "なくす" : "変える";
      if (!changes.has(name)) changes.set(name, { name, action });
      rest = rest.slice(item[0].length);
    }
  }
  return [...changes.values()];
}

/** PDF の文字を、上から順の行にする */
export async function readPdfLines(data: Uint8Array): Promise<string[]> {
  const task = getDocument({ data, verbosity: 0 });
  const doc = await task.promise;
  const lines: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const { items } = await page.getTextContent();
    const rows: { y: number; parts: { x: number; s: string }[] }[] = [];
    for (const it of items) {
      if (!("str" in it) || !it.str.trim()) continue;
      const [x, y] = [it.transform[4], it.transform[5]];
      const row = rows.find((r) => Math.abs(r.y - y) < 4);
      if (row) row.parts.push({ x, s: it.str });
      else rows.push({ y, parts: [{ x, s: it.str }] });
    }
    for (const { parts } of rows.sort((a, b) => b.y - a.y)) {
      lines.push(
        parts
          .sort((a, b) => a.x - b.x)
          .map((part) => part.s)
          .join("")
      );
    }
  }
  await task.destroy();
  return lines;
}

export type OrdinanceSource = { key: string; billId: string; pdfUrl: string };

/** 条例の議案（時間の順）。要約がまだ無い議案も、公開した日から使えるように読んでおく */
export function ordinanceBills(sessions: ScrapedSession[]): OrdinanceSource[] {
  const { ordered, rowKeyOf } = resolveBillRows(sessions);
  return ordered.flatMap(({ bills }) =>
    bills.flatMap((bill) => {
      const key = rowKeyOf.get(bill);
      if (bill.kind !== "bill" || !/条例.*(?:改正|制定|廃止)/.test(bill.name)) {
        return [];
      }
      return key && bill.pdfUrl
        ? [{ key, billId: uuidV5(`bill:${key}`), pdfUrl: bill.pdfUrl }]
        : [];
    })
  );
}

/** 続けてこの回数つながらなければ、残りは次の日にする（取り込み全体の時間を使い切らない） */
const MAX_FETCH_FAILURES = 3;

/** まだ読んでいない議案だけを読んで足す。読めない議案は unread を付けて残す */
export async function buildOrdinanceChanges(
  sources: readonly OrdinanceSource[],
  known: readonly OrdinanceChangeBill[],
  readPdf: (url: string) => Promise<Uint8Array>
): Promise<{ bills: OrdinanceChangeBill[]; notes: string[] }> {
  const knownChanges = new Map(
    known.filter((b) => !b.unread).map((b) => [b.key, b.changes])
  );
  const bills: OrdinanceChangeBill[] = [];
  const notes: string[] = [];
  let failures = 0;
  const fetchPdf = async (url: string) => {
    if (failures >= MAX_FETCH_FAILURES) {
      throw new Error("続けてつながらないので、次に回します");
    }
    failures++;
    const data = await readPdf(url);
    failures = 0;
    return data;
  };
  for (const { key, billId, pdfUrl } of sources) {
    try {
      const changes =
        ORDINANCE_CHANGES_BY_HAND[key] ??
        knownChanges.get(key) ??
        readChanges(await readPdfLines(await fetchPdf(pdfUrl)));
      bills.push({ billId, key, changes });
    } catch (e) {
      bills.push({ billId, key, changes: [], unread: true });
      notes.push(`${key}: ${(e as Error).message}`);
    }
  }
  return { bills, notes };
}

export const ordinanceChangesPath = path.join(
  repoRoot,
  "data/yokohama/ordinance-changes.json"
);

/** 作り直して書き、ひとことを返す */
export async function writeOrdinanceChanges(
  readPdf: (url: string) => Promise<Uint8Array>
): Promise<string> {
  const known: OrdinanceChangeBill[] = JSON.parse(
    await readFile(ordinanceChangesPath, "utf8")
  );
  const { bills, notes } = await buildOrdinanceChanges(
    ordinanceBills(
      await readSessions(path.join(repoRoot, "data/yokohama/sessions"))
    ),
    known,
    readPdf
  );
  const lines = bills.map((b) => JSON.stringify(b));
  await writeFile(ordinanceChangesPath, `[\n${lines.join(",\n")}\n]\n`);
  const count = bills.reduce((sum, b) => sum + b.changes.length, 0);
  return [
    `議案で変わる条例: 議案 ${bills.length} 件・のべ ${count} 条例`,
    ...notes.map((note) => `  見直し: ${note}`),
  ].join("\n");
}
