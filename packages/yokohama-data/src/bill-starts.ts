/**
 * 要約の先頭の starts:（始まる日）を、Neon の議案の行（id）ごとにまとめる。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-bill-starts
 *
 * 書き出し先：data/yokohama/bill-starts.json（サイトが議案の id で引く）。
 * 要約を足したり直したりしたら作り直す（要約の bot は PR を作るときに作り直す。
 * 作り直し忘れは bill-starts.test.ts で止まる）。
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildSyncPayload,
  type ContentFile,
  readContentFiles,
  readSessions,
  type Start,
  uuidV5,
} from "./build-sync";
import type { ScrapedSession } from "./types";

/** 議案の id → 始まる日（日付の順） */
export type BillStartsFile = Record<string, Start[]>;

/**
 * normal の要約から pick で取り出したものを、Neon の議案の行（id）ごとにまとめる。
 * pick が null を返した要約（書いていない議案）は入れない。bill-wards.ts でも使う。
 */
export function collectByBill<T>(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[],
  pick: (f: ContentFile) => T | null
): Record<string, T> {
  // 要約がどの議案の行に当たるかは、Neon に書くときと同じ道筋で決める（当たらなければ止まる）
  const { contents } = buildSyncPayload(sessions, contentFiles);
  const billIdOfContent = new Map(contents.map((c) => [c.id, c.bill_id]));
  const out: Record<string, T> = {};
  for (const f of contentFiles) {
    if (f.level !== "normal") continue;
    const value = pick(f);
    if (value === null) continue;
    const billId = billIdOfContent.get(
      uuidV5(`content:${f.slug}:${f.billNumber}:normal`)
    );
    if (!billId) {
      throw new Error(`議案が見つかりません: ${f.slug}/${f.billNumber}`);
    }
    out[billId] = value;
  }
  return out;
}

export function buildBillStarts(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[]
): BillStartsFile {
  return collectByBill(sessions, contentFiles, (f) =>
    f.starts.length > 0 ? f.starts : null
  );
}

/** 議案の id ごとの値を、1 つの議案を 1 行に書く（ファイルを小さくしつつ、差分は議案ごとに見える） */
export function stringifyByBill(values: Record<string, unknown>): string {
  const lines = Object.keys(values)
    .sort()
    .map((id) => `${JSON.stringify(id)}:${JSON.stringify(values[id])}`);
  return lines.length === 0 ? "{}\n" : `{\n${lines.join(",\n")}\n}\n`;
}

export function stringifyBillStarts(starts: BillStartsFile): string {
  return stringifyByBill(starts);
}

export const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);
export const billStartsPath = path.join(
  repoRoot,
  "data/yokohama/bill-starts.json"
);

/** data/yokohama の会期と要約から bill-starts.json の中身を作る */
export async function buildBillStartsFromRepo(): Promise<string> {
  return stringifyBillStarts(
    buildBillStarts(
      await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
      await readContentFiles(path.join(repoRoot, "data/yokohama/contents"))
    )
  );
}

/** 今の bill-starts.json（無ければ空） */
export async function readBillStartsFile(): Promise<string> {
  try {
    return await readFile(billStartsPath, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw e;
  }
}

async function main() {
  const text = await buildBillStartsFromRepo();
  await writeFile(billStartsPath, text);
  const count = text.split("\n").filter((l) => l.startsWith('"')).length;
  console.log(`bill-starts.json: ${count} 件の議案`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
