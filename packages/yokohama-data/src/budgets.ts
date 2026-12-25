/**
 * 一般会計の当初予算の「款（かん）」ごとの額を、詳しい要約（hard）の第1表からまとめる。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-budgets
 *
 * 書き出し先：data/yokohama/budgets.json（サイトの「市のお金」の図の元）。
 * 毎年の第1回定例会で新しい年度の予算の要約が入ったら作り直す。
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
export type Budget = {
  /** 年度の始まる年（西暦） */
  fiscalYear: number;
  billId: string;
  /** 総額（表の合計の行） */
  total: number;
  spending: BudgetRow[];
  income: BudgetRow[];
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

/** 新しい年度が先 */
export function buildBudgets(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[]
): Budget[] {
  const { contents } = buildSyncPayload(sessions, contentFiles);
  const billIdOf = new Map(contents.map((c) => [c.id, c.bill_id]));
  return sessions
    .flatMap(({ slug, bills }) =>
      bills.flatMap((bill): Budget[] => {
        const fiscalYear = budgetFiscalYear(bill.name);
        const file = contentFiles.find(
          (f) =>
            f.slug === slug &&
            f.billNumber === bill.billNumber &&
            f.level === "hard"
        );
        if (fiscalYear === null || !file) return [];
        const billId = billIdOf.get(
          uuidV5(`content:${slug}:${bill.billNumber}:hard`)
        );
        if (!billId) throw new Error(`議案が見つかりません: ${bill.key}`);
        return [{ fiscalYear, billId, ...readBudgetTables(file.content) }];
      })
    )
    .sort((a, b) => b.fiscalYear - a.fiscalYear);
}

export const budgetsPath = path.join(repoRoot, "data/yokohama/budgets.json");

export async function buildBudgetsFromRepo(): Promise<Budget[]> {
  return buildBudgets(
    await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
    await readContentFiles(path.join(repoRoot, "data/yokohama/contents"))
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const budgets = await buildBudgetsFromRepo();
  const lines = budgets.map((b) => JSON.stringify(b));
  await writeFile(budgetsPath, `[\n${lines.join(",\n")}\n]\n`);
  console.log(`budgets.json: ${budgets.length} 年度分`);
}
