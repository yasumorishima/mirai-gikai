/**
 * 市の施設の管理をまかせる相手（指定管理者）を、市の議案の PDF の表からまとめる。
 * 表は「名称・所在地・指定管理者の名称・指定の期間」の 4 列で、罫線で区切られている。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-managers
 *
 * 書き出し先：data/yokohama/managers.json（サイトの「市の施設をまかせる相手」の元）。
 * まだ読んでいない議案の PDF だけを取りに行く。表の形が違うものは書かずに知らせる。
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { repoRoot } from "./bill-starts";
import { isDecided } from "./budgets";
import { readSessions, resolveBillRows, uuidV5 } from "./build-sync";
import { buildPlaces, type CityLists } from "./facility-places";
import { MANAGERS_BY_HAND } from "./managers-by-hand";
import type { ScrapedSession } from "./types";
import { findLines, type PdfLine } from "./votes-pdf";

export type Designation = {
  /** 施設の名前（市の議案のとおり） */
  facility: string;
  /** まかせる団体。代表者の名前は入れない */
  manager: string;
  /** 始まる日（YYYY-MM-DD）。「施設を使い始める日」のように日付が無ければ null */
  from: string | null;
  /** 終わる日（YYYY-MM-DD） */
  until: string;
};

export type ManagerBill = {
  billId: string;
  /** 議案の番号（会期と番号） */
  key: string;
  rows: Designation[];
  /** 表が読めなかった議案。次に動いたときに、また読む */
  unread?: true;
};

type Item = { s: string; x: number; y: number; width: number };
export type TablePage = { items: Item[]; lines: PdfLine[] };

/** 市の PDF で、字体の違う漢字が外字になっている名前。外字の番号は PDF ごとに違うので、名前ごと直す */
const GAIJI_NAMES: Record<string, string> = {
  "横浜市\ue007町地域ケアプラザ": "横浜市樽町地域ケアプラザ",
  "横浜市戸\ue00b地域療育センター": "横浜市戸塚地域療育センター",
};

/** これより短い線は、罫線の太さや飾り */
const LINE_MIN = 8;
/** 同じ罫線とみなす幅 */
const SAME = 4;
/** 罫線の x（名称・所在地・管理者の名称・期間の境目）は 5 本 */
const COLUMNS = 4;

const distinct = (values: number[]): number[] =>
  values
    .sort((a, b) => a - b)
    .filter((v, i, all) => i === 0 || v - all[i - 1] > SAME);

/** 1 ページの表を、行ごとの 4 つの欄（欄の中は行の配列）にする。表が無ければ null */
export function readRows({ items, lines }: TablePage): string[][][] | null {
  const tall = lines.filter(
    ({ from, to }) =>
      Math.abs(from.x - to.x) < 1 && Math.abs(from.y - to.y) > LINE_MIN
  );
  const wide = lines.filter(
    ({ from, to }) =>
      Math.abs(from.y - to.y) < 1 && Math.abs(from.x - to.x) > LINE_MIN
  );
  // ページの枠（表の外側の四角）は、高さがページいっぱいにある
  const inside = tall.filter(({ from, to }) => Math.abs(from.y - to.y) < 640);
  const all = distinct(inside.map((l) => l.from.x)).map((x) => {
    const own = inside.filter((l) => Math.abs(l.from.x - x) < SAME);
    return {
      x,
      ys: own.flatMap((l) => [l.from.y, l.to.y]),
      height: own.reduce((sum, l) => sum + Math.abs(l.from.y - l.to.y), 0),
    };
  });
  // 参考のページの、文字を囲む小さな枠（縦の線 2 本）は表ではない
  if (all.length <= 2) return null;
  // 欄の中の小さな枠の線は、表の列の線より短い
  const tallest = Math.max(...all.map((l) => l.height));
  const columns = all.filter((l) => l.height > tallest / 2);
  if (columns.length !== COLUMNS + 1) return [];
  const xs = columns.map((l) => l.x);
  const [left] = xs;
  // 次のページへ続く表には下の線が、前のページから続く表には上の線が無いことがあるので、縦の線の端も使う
  const ends = columns[1].ys;
  const ys = distinct([
    ...wide
      .filter(({ from, to }) => Math.abs(Math.min(from.x, to.x) - left) < SAME)
      .map((l) => l.from.y)
      .filter(
        (y) => y < Math.max(...ends) + SAME && y > Math.min(...ends) - SAME
      ),
    Math.min(...ends),
    Math.max(...ends),
  ]).reverse();
  const rows: string[][][] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const cells = xs.slice(0, -1).map((x, c) => {
      const inCell = items
        .filter(
          (it) =>
            it.y < ys[i] &&
            it.y > ys[i + 1] &&
            it.x + it.width / 2 > x &&
            it.x + it.width / 2 < xs[c + 1]
        )
        .sort((a, b) => b.y - a.y || a.x - b.x);
      const cellLines: { y: number; s: string }[] = [];
      for (const it of inCell) {
        const last = cellLines.at(-1);
        if (last && Math.abs(last.y - it.y) < SAME) last.s += it.s;
        else cellLines.push({ y: it.y, s: it.s });
      }
      return cellLines.map((l) => clean(l.s)).filter(Boolean);
    });
    rows.push(cells);
  }
  return rows;
}

/** 全角・半角をそろえる。かっこは、文の中で使う全角にする */
const clean = (s: string): string =>
  s
    .normalize("NFKC")
    .replace(/\s/g, "")
    .replaceAll("(", "（")
    .replaceAll(")", "）")
    // 「YMCA」の M が、形の同じキリル文字になっている PDF がある
    .replaceAll("М", "M")
    // 「事」の異体字
    .replaceAll("亊", "事");

/** 代表者の肩書き。ここから後ろは人の名前 */
const PERSON =
  /(?:代表者|代表取締役|取締役|理事長|会長|代表理事|代表社員|代表$|館長|委員長|支部長|支社長|支店長|所長|社長|執行役員|業務執行)/;

/** 「社会福祉法人○○会 理事長 △△」から、団体の名前だけを取り出す */
export function managerName(lines: readonly string[]): string {
  const text = lines.map((line) => `${line}\n`).join("");
  const at = PERSON.exec(text)?.index ?? text.length;
  return (
    text
      .slice(0, at)
      .replaceAll("\n", "")
      // 肩書きの前に、位置合わせの数字が残っている PDF がある
      .replace(/(?<=[^\d])0+$/, "")
  );
}

const DATE = /(令和|平成)(元|\d+)年(\d+)月(\d+)日/;

const iso = (year: number, month: string, day: string): string =>
  `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

const yearOf = (era: string, y: string): number =>
  (era === "令和" ? 2018 : 1988) + (y === "元" ? 1 : Number(y));

/** 「令和8年4月1日から令和13年3月31日まで」を読む */
export function readPeriod(
  text: string
): Pick<Designation, "from" | "until"> | null {
  const start = new RegExp(`^${DATE.source}から`).exec(text);
  const from = start && iso(yearOf(start[1], start[2]), start[3], start[4]);
  const end = new RegExp(`${DATE.source}まで$`).exec(text);
  if (end) {
    // 日付でない始まりは「○○の供用開始の日から」「条例の施行の日から」
    if (!from && !/の日から/.test(text)) return null;
    return { from, until: iso(yearOf(end[1], end[2]), end[3], end[4]) };
  }
  const sameYear = /から同年(\d+)月(\d+)日まで$/.exec(text);
  return from && sameYear
    ? {
        from,
        until: iso(Number(from.slice(0, 4)), sameYear[1], sameYear[2]),
      }
    : null;
}

/** 議案 1 件の表を読む。形が違えば、分かるように落とす */
export function readDesignations(pages: readonly TablePage[]): Designation[] {
  const rows: string[][][] = [];
  for (const page of pages) {
    const found = readRows(page);
    if (!found) continue;
    if (found.length === 0) throw new Error("表の列が 4 つではありません");
    for (const row of found) {
      const [name, address, , period] = row.map((c) => c.join(""));
      // 見出し
      if (address === "所在地" || /^指定の?期間$/.test(period)) continue;
      if (/^名称$/.test(name)) continue;
      const last = rows.at(-1);
      // 前のページから続く行は、書かれている欄だけに続きがある
      if (last && (!name || !period || !address)) {
        for (const [i, cell] of row.entries()) last[i].push(...cell);
        continue;
      }
      rows.push(row.map((cell) => [...cell]));
    }
  }
  if (rows.length === 0) throw new Error("表がありません");
  let manager = "";
  let period = "";
  return rows.map(([name, , managerLines, periodLines]) => {
    // 紙では見えない「ああああ」が、名前のあとに残っている PDF がある
    const written = name.join("").replace(/あ{3,}$/, "");
    const facility = GAIJI_NAMES[written] ?? written;
    const nextManager = managerName(managerLines);
    const nextPeriod = periodLines.join("");
    if (nextManager !== "同") manager = nextManager;
    if (nextPeriod !== "同") period = nextPeriod;
    const days = readPeriod(period);
    if (!facility || !manager) throw new Error("名前の無い行があります");
    if (/\p{Co}/u.test(facility + manager)) {
      throw new Error(`外字があります: ${facility}（${manager}）`);
    }
    if (!days) throw new Error(`期間が読めません: ${period}`);
    return { facility, manager, ...days };
  });
}

export async function readTablePages(data: Uint8Array): Promise<TablePage[]> {
  const task = getDocument({ data, verbosity: 0 });
  const doc = await task.promise;
  const pages: TablePage[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items = content.items.flatMap((it): Item[] =>
      "str" in it && it.str.trim()
        ? [
            {
              s: it.str,
              x: it.transform[4],
              y: it.transform[5],
              width: it.width,
            },
          ]
        : []
    );
    pages.push({ items, lines: findLines(await page.getOperatorList()) });
  }
  await task.destroy();
  return pages;
}

export type ManagerSource = { key: string; billId: string; pdfUrl: string };

/**
 * 指定管理者を決めた議案（可決されたもの・報告して承認されたもの）。時間の順。
 * 要約がまだ無い議案は、サイトにページが無くリンクが切れるので、要約ができてから載せる
 */
export function managerBills(
  sessions: ScrapedSession[],
  hasSummary: (key: string) => boolean
): ManagerSource[] {
  const { ordered, rowKeyOf } = resolveBillRows(sessions);
  return ordered.flatMap(({ bills }) =>
    bills.flatMap((bill) => {
      const key = rowKeyOf.get(bill);
      const named = bill.name.normalize("NFKC").includes("指定管理者の指定");
      if (bill.kind !== "bill" || !named || !isDecided(bill.result)) return [];
      return key && bill.pdfUrl && hasSummary(key)
        ? [{ key, billId: uuidV5(`bill:${key}`), pdfUrl: bill.pdfUrl }]
        : [];
    })
  );
}

/** 続けてこの回数つながらなければ、残りは次の日にする（取り込み全体の時間を使い切らない） */
const MAX_FETCH_FAILURES = 3;

/**
 * まだ読んでいない議案だけを読んで足す。読めない議案は unread を付けて残す
 * （managers.json が変わるので、ほかに変更が無い日も PR ができて気づける）
 */
export async function buildManagers(
  sources: readonly ManagerSource[],
  known: readonly ManagerBill[],
  readPdf: (url: string) => Promise<Uint8Array>
): Promise<{ bills: ManagerBill[]; notes: string[] }> {
  const knownRows = new Map(
    known.filter((b) => !b.unread).map((b) => [b.key, b.rows])
  );
  const bills: ManagerBill[] = [];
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
      const rows =
        MANAGERS_BY_HAND[key] ??
        knownRows.get(key) ??
        readDesignations(await readTablePages(await fetchPdf(pdfUrl)));
      bills.push({ billId, key, rows });
    } catch (e) {
      bills.push({ billId, key, rows: [], unread: true });
      notes.push(`${key}: ${(e as Error).message}`);
    }
  }
  return { bills, notes };
}

export const managersPath = path.join(repoRoot, "data/yokohama/managers.json");

const dataPath = (name: string) => path.join(repoRoot, "data/yokohama", name);

const readData = async (name: string) =>
  JSON.parse(await readFile(dataPath(name), "utf8"));

export async function readCityLists(): Promise<CityLists> {
  return {
    buildings: (await readData("city-buildings.json")).rows,
    parks: await readData("city-parks.json"),
    wards: await readData("wards.json"),
  };
}

/** 作り直して書き、ひとことを返す（施設の区と数字 facility-places.json も合わせる） */
export async function writeManagers(
  readPdf: (url: string) => Promise<Uint8Array>
): Promise<string> {
  const known: ManagerBill[] = JSON.parse(await readFile(managersPath, "utf8"));
  const { bills, notes } = await buildManagers(
    managerBills(
      await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
      (key) =>
        existsSync(
          path.join(
            repoRoot,
            "data/yokohama/contents",
            `${key.replace(":", "/")}.normal.md`
          )
        )
    ),
    known,
    readPdf
  );
  const lines = bills.map((b) => JSON.stringify(b));
  await writeFile(managersPath, `[\n${lines.join(",\n")}\n]\n`);
  const { places, notes: unplaced } = buildPlaces(
    bills.flatMap((b) => b.rows.map((row) => row.facility)),
    await readCityLists()
  );
  const placeLines = Object.entries(places).map(
    ([name, place]) => `${JSON.stringify(name)}: ${JSON.stringify(place)}`
  );
  await writeFile(
    dataPath("facility-places.json"),
    `{\n${placeLines.join(",\n")}\n}\n`
  );
  const count = bills.reduce((sum, b) => sum + b.rows.length, 0);
  return [
    `市の施設をまかせる相手: 議案 ${bills.length} 件・${count} 行`,
    ...[...notes, ...unplaced].map((note) => `  見直し: ${note}`),
  ].join("\n");
}
