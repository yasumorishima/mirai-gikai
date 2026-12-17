/**
 * 要約の先頭の wards:（議案の場所のある区）を、Neon の議案の行（id）ごとにまとめる。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data build-bill-wards
 *
 * 書き出し先：data/yokohama/bill-wards.json（サイトの「区で探す」と議案ページが議案の id で引く）。
 * 要約を足したり直したりしたら作り直す（要約の bot は PR を作るときに作り直す。
 * 作り直し忘れは bill-wards.test.ts で止まる）。
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectByBill, repoRoot, stringifyByBill } from "./bill-starts";
import { type ContentFile, readContentFiles, readSessions } from "./build-sync";
import type { ScrapedSession } from "./types";

/** 議案の id → 区（市の並びの順） */
export type BillWardsFile = Record<string, string[]>;

export function buildBillWards(
  sessions: ScrapedSession[],
  contentFiles: ContentFile[]
): BillWardsFile {
  return collectByBill(sessions, contentFiles, (f) =>
    f.wards.length > 0 ? f.wards : null
  );
}

export const billWardsPath = path.join(
  repoRoot,
  "data/yokohama/bill-wards.json"
);

/** data/yokohama の会期と要約から bill-wards.json の中身を作る */
export async function buildBillWardsFromRepo(): Promise<string> {
  return stringifyByBill(
    buildBillWards(
      await readSessions(path.join(repoRoot, "data/yokohama/sessions")),
      await readContentFiles(path.join(repoRoot, "data/yokohama/contents"))
    )
  );
}

/** 今の bill-wards.json（無ければ空） */
export async function readBillWardsFile(): Promise<string> {
  try {
    return await readFile(billWardsPath, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw e;
  }
}

async function main() {
  const text = await buildBillWardsFromRepo();
  await writeFile(billWardsPath, text);
  const count = text.split("\n").filter((l) => l.startsWith('"')).length;
  console.log(`bill-wards.json: ${count} 件の議案`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
