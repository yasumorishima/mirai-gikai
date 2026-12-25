/**
 * 市の予算の額を、詳しい要約（hard）からまとめる：一般会計の当初予算の「款（かん）」ごとの額、
 * 年度の途中の補正予算、ほかの会計（特別会計・公営企業会計）の当初予算。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-budgets
 *
 * 書き出し先：data/yokohama/budgets.json（サイトの「市のお金」の図の元）。
 * 会期の取り込み（結果が入る）と、要約の bot（要約が入る）が、そのたびに作り直す。
 * 表を足した額が合計と合わなければ、書き出さずに止まる。
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot } from "./bill-starts";
import {
  buildSyncPayload,
  type ContentFile,
  readContentFiles,
  readSessions,
  uuidV5,
} from "./build-sync";
import type { ScrapedSession } from "./types";

/** 款の名前と額（円）。要約の表は 1 万円より下を「約」で丸めていることがある */
export type BudgetRow = [name: string, yen: number];
/** 年度の途中で一般会計の予算を変えたもの（補正予算） */
export type BudgetChange = {
  /** 第何号か */
  number: number;
  /** 増やした額（減らしたら負） */
  yen: number;
  /** 変えたあとの総額 */
  total: number;
  billId: string;
  /** やさしい題名（normal の要約の題） */
  title: string;
};

/** ほかの会計の当初予算 */
export type OtherAccount = {
  /** 「国民健康保険事業費会計」 */
  name: string;
  kind: "special" | "enterprise";
  /** 支出の予算（公営企業会計は、収益的支出と資本的支出の和） */
  yen: number;
  billId: string;
};

/** 一般会計の決算（1 年間に実際に入ったお金と使ったお金） */
export type Settlement = {
  billId: string;
  /** 使えることになっていた額（途中で変えた分と、前の年度から回した分も入れた予算） */
  planned: number;
  /** 入ったお金（収入済額） */
  income: number;
  /** 使ったお金（支出済額） */
  spent: number;
  /** 次の年度に回して使う分（翌年度繰越額） */
  carried: number;
  /** 使わなかった分（不用額） */
  unused: number;
  /** 使ったお金の、款ごとの額 */
  spending: BudgetRow[];
};

export type Budget = {
  /** 年度の始まる年（西暦） */
  fiscalYear: number;
  billId: string;
  /** 総額（表の合計の行） */
  total: number;
  spending: BudgetRow[];
  income: BudgetRow[];
  changes: BudgetChange[];
  /** 途中の号がまだ無くて、その後の号を changes に入れていないか */
  moreChanges: boolean;
  /** その年度の会計の要約が全部そろうまでは空 */
  accounts: OtherAccount[];
  /** 決算。市会で認定され、要約がそろうまでは null */
  settlement: Settlement | null;
};

const UNITS = { 兆: 1e12, 億: 1e8, 万: 1e4, 千: 1e3, "": 1 } as const;

/** 「約1兆7,400億1,641万円」→ 1740016410000。読めなければ止まる */
export function parseYen(text: string): number {
  const t = text.normalize("NFKC").replace(/^約/, "").replaceAll(",", "");
  if (!/^(?=\d)(?:\d+(?:\.\d+)?[兆億万千])*(?:\d+)?円$/.test(t)) {
    throw new Error(`金額の形が違います: ${text}`);
  }
  let sum = 0;
  for (const [, n, unit] of t.matchAll(/(\d+(?:\.\d+)?)([兆億万千]?)/g)) {
    sum += Number(n) * UNITS[unit as keyof typeof UNITS];
  }
  return Math.round(sum);
}

/** 1 行ごとの丸め（1 万円まで）が積み重なっても、これより大きくはずれない */
const ROUNDING_YEN = 1e6;

/** 要約の中の、first の行がある表（款 | 金額）を読む */
function readTable(content: string, first: string): [BudgetRow[], number] {
  const table = content
    .split(/\n(?!\|)/)
    .find((block) =>
      new RegExp(`^\\|\\s*(?:\\d+\\s*)?${first}\\s*\\|`, "m").test(block)
    );
  if (!table) throw new Error(`「${first}」のある表がありません`);
  const rows = table.split("\n").flatMap((line): BudgetRow[] => {
    const [name, amount] = line
      .split("|")
      .slice(1, 3)
      .map((cell) => cell.trim());
    return amount && /\d/.test(amount)
      ? [[name.replace(/^\d+\s*/, ""), parseYen(amount)]]
      : [];
  });
  const total = rows.find(([name]) => name.endsWith("合計"));
  if (!total) throw new Error(`「${first}」の表に合計の行がありません`);
  const items = rows.filter((row) => row !== total);
  const sum = items.reduce((acc, [, yen]) => acc + yen, 0);
  if (Math.abs(sum - total[1]) > ROUNDING_YEN) {
    throw new Error(
      `「${first}」の表の和 ${sum} が合計 ${total[1]} と違います`
    );
  }
  return [items, total[1]];
}

export function readBudgetTables(
  content: string
): Pick<Budget, "total" | "spending" | "income"> {
  const [spending, total] = readTable(content, "議会費");
  const [income, incomeTotal] = readTable(content, "市税");
  if (total !== incomeTotal) {
    throw new Error(
      `歳入の合計 ${incomeTotal} と歳出の合計 ${total} が違います`
    );
  }
  return { total, spending, income };
}

/** 「令和８年度横浜市一般会計予算」→ 2026。当初予算の議案でなければ null */
export function budgetFiscalYear(billName: string): number | null {
  const match = /^令和(元|\d+)年度横浜市一般会計予算$/.exec(
    billName.normalize("NFKC").replace(/\s/g, "")
  );
  if (!match) return null;
  return 2018 + (match[1] === "元" ? 1 : Number(match[1]));
}

/** 「令和７年度横浜市一般会計補正予算（第３号）…」→ 年度と号。補正予算でなければ null */
export function budgetChangeOf(
  billName: string
): { fiscalYear: number; number: number } | null {
  const match = /^令和(元|\d+)年度横浜市一般会計補正予算\(第(\d+)号\)/.exec(
    billName.normalize("NFKC").replace(/\s/g, "")
  );
  if (!match) return null;
  return {
    fiscalYear: 2018 + (match[1] === "元" ? 1 : Number(match[1])),
    number: Number(match[2]),
  };
}

const YEN = "(約?[\\d,兆億万千]+円)";

/** 補正予算の要約から、変えた額と、変えたあとの総額（書いてあれば）を読む */
export function readBudgetChange(content: string): {
  yen: number;
  total: number | null;
} {
  const text = content.normalize("NFKC");
  const delta = new RegExp(`${YEN}を(追加|減額|加え)`).exec(text);
  if (!delta) throw new Error("補正予算の増減の額が読めません");
  const total = new RegExp(
    `(?:総額|追加し|減額し|、)[^。\\n]{0,20}?${YEN}と(?:する|し|なり)`
  ).exec(text);
  return {
    yen: parseYen(delta[1]) * (delta[2] === "減額" ? -1 : 1),
    total: total ? parseYen(total[1]) : null,
  };
}

/**
 * 号の順につなぐ。途中の号がまだ無ければ（要約待ち・議決待ち）、その前までにする。
 * 総額が前の総額＋増減と合わなければ止まる
 */
export function chainChanges(
  initial: number,
  changes: readonly (Omit<BudgetChange, "total"> & { total: number | null })[]
): BudgetChange[] {
  const chain: BudgetChange[] = [];
  let current = initial;
  for (const change of [...changes].sort((a, b) => a.number - b.number)) {
    if (change.number !== chain.length + 1) break;
    const expected = current + change.yen;
    if (
      change.total !== null &&
      Math.abs(change.total - expected) > ROUNDING_YEN
    ) {
      throw new Error(
        `補正予算第${change.number}号の総額 ${change.total} が ${expected} と違います`
      );
    }
    current = change.total ?? expected;
    chain.push({ ...change, total: current });
  }
  return chain;
}

/**
 * 市会で、出されたとおりに決まった議案か（出たばかりの予算を、決まったものとして載せない。
 * 修正して可決したものは、要約の額と違うので入れない）
 */
export function isDecided(result: string | null): boolean {
  const text = (result ?? "").normalize("NFKC");
  return /可決|承認|了承|認定/.test(text) && !/不承認|不認定|修正/.test(text);
}

/** 「令和７年度横浜市一般会計歳入歳出決算」→ 2025。一般会計の決算でなければ null */
export function settlementFiscalYear(billName: string): number | null {
  const match = /^令和(元|\d+)年度横浜市一般会計歳入歳出決算$/.exec(
    billName.normalize("NFKC").replace(/\s/g, "")
  );
  if (!match) return null;
  return 2018 + (match[1] === "元" ? 1 : Number(match[1]));
}

/** 一般会計の決算の要約から、入ったお金・使ったお金と、款ごとの使ったお金を読む */
export function readSettlement(content: string): Omit<Settlement, "billId"> {
  const rows = content
    .normalize("NFKC")
    .replaceAll("*", "")
    .split("\n")
    .map((line) => line.split("|").map((cell) => cell.trim()));
  const yen = (cell: string | undefined) =>
    cell && /^\d[\d,]*円?$/.test(cell)
      ? Number(cell.replace(/[,円]/g, ""))
      : null;
  /** その列の名前がある表の、見出しの行と中の行 */
  const table = (test: (head: string[]) => boolean) => {
    const at = rows.findIndex(test);
    if (at < 0) return null;
    const end = rows.findIndex((r, i) => i > at && r.length < 3);
    return {
      head: rows[at],
      body: rows.slice(at + 2, end < 0 ? undefined : end),
    };
  };
  const spendingTable = table(
    (r) => r.includes("款") && r.includes("支出済額")
  );
  if (!spendingTable) throw new Error("使ったお金の表がありません");
  const spentAt = spendingTable.head.indexOf("支出済額");
  const all = spendingTable.body.flatMap((r): BudgetRow[] => {
    const value = yen(r[spentAt]);
    return value === null ? [] : [[r[1].replace(/^\d+\s*/, ""), value]];
  });
  const spending = all.filter(([name]) => !name.endsWith("合計"));

  // 全体の額：「全体」の表（区分 | 歳入 | 歳出）か、款の表の合計の行
  const whole = table((r) => r.includes("歳入") && r.includes("歳出"));
  const incomeTable = table((r) => r.includes("款") && r.includes("収入済額"));
  const wholeOf = (label: RegExp, side: "歳入" | "歳出") => {
    if (whole) {
      const row = whole.body.find((r) => label.test(r[1]));
      return yen(row?.[whole.head.indexOf(side)]);
    }
    const from = side === "歳入" ? incomeTable : spendingTable;
    const row = from?.body.find((r) => r[1].endsWith("合計"));
    const at = from?.head.findIndex((head) => label.test(head)) ?? -1;
    return at < 0 ? null : yen(row?.[at]);
  };
  const planned = wholeOf(/^予算現額$/, "歳出");
  const income = wholeOf(/収入済額/, "歳入");
  const spent = wholeOf(/支出済額/, "歳出");
  const carried = wholeOf(/翌年度繰越額/, "歳出");
  const unused = wholeOf(/不用額/, "歳出");
  if (
    planned === null ||
    income === null ||
    spent === null ||
    carried === null ||
    unused === null
  ) {
    throw new Error("決算の全体の額が読めません");
  }
  const sum = spending.reduce((acc, [, value]) => acc + value, 0);
  if (sum !== spent) {
    throw new Error(`使ったお金の表の和 ${sum} が合計 ${spent} と違います`);
  }
  if (spent + carried + unused !== planned) {
    throw new Error(
      `使ったお金・次の年度に回す分・使わなかった分の和が、予算 ${planned} と違います`
    );
  }
  return { planned, income, spent, carried, unused, spending };
}

/** 「令和８年度横浜市水道事業会計予算」→ 年度と会計の名前。一般会計・補正予算なら null */
export function otherAccountOf(
  billName: string
): { fiscalYear: number; name: string } | null {
  const match = /^令和(元|\d+)年度横浜市(.+会計)予算$/.exec(
    billName.normalize("NFKC").replace(/\s/g, "")
  );
  if (!match || match[2] === "一般会計") return null;
  return {
    fiscalYear: 2018 + (match[1] === "元" ? 1 : Number(match[1])),
    name: match[2],
  };
}

/** 特別会計の総額・公営企業会計の支出の和を読む */
export function readOtherAccount(
  content: string
): Pick<OtherAccount, "kind" | "yen"> {
  const text = content.normalize("NFKC").replaceAll("*", "");
  const rows = text.split("\n").flatMap((line) => {
    const cells = line.split("|").map((cell) => cell.trim());
    const name = cells.find((cell) => /第\d+款/.test(cell));
    const amount = cells.at(-2);
    return name && amount && /\d円$|[兆億万千]円$/.test(amount)
      ? [{ name, yen: parseYen(amount) }]
      : [];
  });
  const sum = (test: (name: string) => boolean) =>
    rows.filter((r) => test(r.name)).reduce((acc, r) => acc + r.yen, 0);
  const capital = sum((name) => name.endsWith("資本的支出"));
  if (capital > 0) {
    const running = sum((name) => /(?:費用|事業費|管理費)$/.test(name));
    if (running === 0) throw new Error("収益的支出が読めません");
    const short = new RegExp(
      `資本的収入額が資本的支出額に[^約\\d。]{0,20}${YEN}`
    ).exec(text);
    if (!short) throw new Error("資本的収入の不足額が読めません");
    const income = sum((name) => /資本的収入$/.test(name));
    if (Math.abs(income + parseYen(short[1]) - capital) > ROUNDING_YEN) {
      throw new Error(
        `資本的収入 ${income} と不足額 ${short[1]} の和が、資本的支出 ${capital} と違います`
      );
    }
    return { kind: "enterprise", yen: running + capital };
  }
  const total = new RegExp(`総額を[^。\\n]{0,20}?それぞれ、?${YEN}と`).exec(
    text
  );
  if (!total) throw new Error("会計の総額が読めません");
  return { kind: "special", yen: parseYen(total[1]) };
}

/** 新しい年度が先 */
export function buildBudgets(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[]
): Budget[] {
  const { contents } = buildSyncPayload(sessions, contentFiles);
  const billIdOf = new Map(contents.map((c) => [c.id, c.bill_id]));
  const fileOf = new Map(
    contentFiles.map((f) => [`${f.slug}:${f.billNumber}:${f.level}`, f])
  );
  // 請願などは名前が似ていても入れない（議案と、専決処分の報告だけ）
  const bills = sessions.flatMap(({ slug, bills }) =>
    bills.flatMap((bill) => {
      const key = `${slug}:${bill.billNumber}`;
      const hard = fileOf.get(`${key}:hard`);
      const billId = billIdOf.get(uuidV5(`content:${key}:hard`));
      if (bill.kind !== "bill" || !isDecided(bill.result)) return [];
      if (!hard || !billId) return [];
      return [
        {
          key,
          name: bill.name,
          content: hard.content,
          title: fileOf.get(`${key}:normal`)?.title ?? hard.title,
          billId,
        },
      ];
    })
  );
  /** どの議案で止まったか分かるように、番号を添える */
  const read = <T>(key: string, fn: () => T): T => {
    try {
      return fn();
    } catch (e) {
      throw new Error(`${key}: ${(e as Error).message}`);
    }
  };
  return bills
    .flatMap(({ key, name, content, billId }): Budget[] => {
      const fiscalYear = budgetFiscalYear(name);
      if (fiscalYear === null) return [];
      const tables = read(key, () => readBudgetTables(content));
      const changes = bills.flatMap((b) => {
        const change = budgetChangeOf(b.name);
        if (change?.fiscalYear !== fiscalYear) return [];
        const { number } = change;
        const { yen, total } = read(b.key, () => readBudgetChange(b.content));
        return [{ number, yen, total, billId: b.billId, title: b.title }];
      });
      const accountCount = sessions
        .flatMap((s) => s.bills)
        .filter(
          (b) => otherAccountOf(b.name)?.fiscalYear === fiscalYear
        ).length;
      const accounts = bills.flatMap((b): OtherAccount[] => {
        const account = otherAccountOf(b.name);
        if (account?.fiscalYear !== fiscalYear) return [];
        const { kind, yen } = read(b.key, () => readOtherAccount(b.content));
        return [{ name: account.name, kind, yen, billId: b.billId }];
      });
      const settled = bills.find(
        (b) => settlementFiscalYear(b.name) === fiscalYear
      );
      const chain = read(key, () => chainChanges(tables.total, changes));
      return [
        {
          fiscalYear,
          billId,
          ...tables,
          changes: chain,
          moreChanges: chain.length < changes.length,
          accounts: accounts.length === accountCount ? accounts : [],
          settlement: settled
            ? {
                billId: settled.billId,
                ...read(settled.key, () => readSettlement(settled.content)),
              }
            : null,
        },
      ];
    })
    .sort((a, b) => b.fiscalYear - a.fiscalYear);
}

export const budgetsPath = path.join(repoRoot, "data/yokohama/budgets.json");

export async function buildBudgetsFromRepo(): Promise<Budget[]> {
  return buildBudgets(
    await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
    await readContentFiles(path.join(repoRoot, "data/yokohama/contents"))
  );
}

/** 作り直して書き、ひとことを返す */
export async function writeBudgets(): Promise<string> {
  const budgets = await buildBudgetsFromRepo();
  const lines = budgets.map((b) => JSON.stringify(b));
  await writeFile(budgetsPath, `[\n${lines.join(",\n")}\n]\n`);
  return `市の予算: ${budgets.length} 年度分`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(await writeBudgets());
}
