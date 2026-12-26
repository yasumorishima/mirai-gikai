/**
 * 横浜市会「議案及び審議結果」から会期ごとの事実データを取り込む。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data scrape            # 一覧の新しい順に 2 会期
 *   pnpm --filter @mirai-gikai/yokohama-data scrape -- --sessions 8
 *   pnpm --filter @mirai-gikai/yokohama-data scrape -- --slug r08-3
 *
 * 書き出し先：
 *   data/yokohama/sessions/<slug>.json  … 事実だけ（公開リポジトリに入れる）
 *   data/yokohama/schedule.json         … 会期の初日・最終日と、今の回・次の回の本会議の予定（市会の日程のページから）
 *   .cache/yokohama-content/<slug>.json … 「内容：」の文（.gitignore 済・要約を書くときの参考）
 *
 * 市のサーバーに負担をかけないよう、1 ページずつ間を空けて取りに行く。
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeBillVotes } from "./bill-votes";
import { writeBudgets } from "./budgets";
import { writeContracts } from "./contracts";
import { writeManagers } from "./managers";
import { writeOrdinanceChanges } from "./ordinance-changes";
import {
  mergePeriods,
  parsePastPeriods,
  parseUpcomingSchedule,
} from "./parse-schedule";
import { parseSessionIndex, parseSessionPage } from "./parse-session";
import { writeSessionResults } from "./session-results";
import { applySourceCorrections } from "./source-corrections";
import type { ScheduleFile, ScrapedSession } from "./types";

export const INDEX_URL = "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/";
const USER_AGENT =
  "mirai-gikai-yokohama-bot (+https://github.com/yasumorishima/mirai-gikai)";
const ALLOWED_HOST = "www.city.yokohama.lg.jp";
const PAST_SCHEDULE_URL =
  "https://www.city.yokohama.lg.jp/shikai/nittei/kako/kako.html";
const UPCOMING_SCHEDULE_URL =
  "https://www.city.yokohama.lg.jp/shikai/nittei/yotei/nittei.html";
export const WAIT_MS = 2000;

export const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);
const factsDir = path.join(repoRoot, "data/yokohama/sessions");
const contentDir = path.join(repoRoot, ".cache/yokohama-content");
const scheduleFile = path.join(repoRoot, "data/yokohama/schedule.json");

async function fetchFromCity(url: string): Promise<Response> {
  const u = new URL(url);
  if (u.protocol !== "https:" || u.host !== ALLOWED_HOST) {
    throw new Error(`市のサイト以外の URL は取りに行きません: ${url}`);
  }
  const res = await fetch(u, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(30000),
    redirect: "error",
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
  return res;
}

export async function fetchHtml(url: string): Promise<string> {
  return await (await fetchFromCity(url)).text();
}

export async function fetchBytes(url: string): Promise<Uint8Array> {
  return new Uint8Array(await (await fetchFromCity(url)).arrayBuffer());
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 前回の JSON と比べて中身が変わったときだけ書く（PR の差分を小さくする） */
export async function writeIfChanged(
  file: string,
  data: unknown
): Promise<boolean> {
  const next = `${JSON.stringify(data, null, 2)}\n`;
  const prev = await readFile(file, "utf8").catch(() => null);
  if (prev === next) return false;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, next);
  return true;
}

function parseArgs(argv: string[]): { sessions: number; slug: string | null } {
  let sessions = 2;
  let slug: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--sessions") sessions = Number(argv[++i]);
    else if (argv[i] === "--slug") slug = argv[++i] ?? null;
  }
  if (!Number.isInteger(sessions) || sessions < 1 || sessions > 40) {
    throw new Error("--sessions は 1〜40 の整数で指定してください");
  }
  if (slug !== null && !/^r\d{2}-r?\d+$/.test(slug)) {
    throw new Error(`--slug の形が違います: ${slug}`);
  }
  return { sessions, slug };
}

async function main() {
  const { sessions, slug } = parseArgs(process.argv.slice(2));
  const index = parseSessionIndex(await fetchHtml(INDEX_URL), INDEX_URL);
  const targets = slug
    ? index.filter((s) => s.name.slug === slug)
    : index.slice(0, sessions);
  if (targets.length === 0) throw new Error("取り込む会期が見つかりません");

  const summary: string[] = [];
  const errors: string[] = [];
  for (const target of targets) {
    await sleep(WAIT_MS);
    try {
      const { session: parsed, content } = parseSessionPage(
        await fetchHtml(target.url),
        target.url
      );
      const session = applySourceCorrections(parsed);
      if (session.slug !== target.name.slug) {
        throw new Error(
          `一覧（${target.name.slug}）とページ（${session.slug}）の会期が一致しません`
        );
      }
      if (session.bills.length === 0) {
        throw new Error(`議案が 1 件も読めません: ${target.url}`);
      }
      const changed = await writeIfChanged(
        path.join(factsDir, `${session.slug}.json`),
        session satisfies ScrapedSession
      );
      await writeIfChanged(
        path.join(contentDir, `${session.slug}.json`),
        content
      );
      const pending = session.bills.filter((b) => b.result === null).length;
      summary.push(
        `${session.slug} ${session.name}: ${session.bills.length} 件（結果未記入 ${pending}）${changed ? " 更新" : ""}`
      );
    } catch (e) {
      // 1 つの会期が読めなくても、ほかの会期は取り込む（前回の JSON はそのまま残る）
      errors.push(
        `${target.name.slug}: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }
  try {
    // 議案の会期が変わると賛否の対応も変わるので、サイトが読む bill-votes.json を作り直す
    summary.push(await writeBillVotes());
  } catch (e) {
    errors.push(`賛否の対応: ${e instanceof Error ? e.message : String(e)}`);
  }
  try {
    // 会期の結果が変わると、定例会ごとの結果のまとめ（session-results.json）も変わる
    summary.push(await writeSessionResults());
  } catch (e) {
    errors.push(`結果のまとめ: ${e instanceof Error ? e.message : String(e)}`);
  }
  try {
    // 予算の議案が可決されると、サイトの「市のお金」に載る（budgets.json）
    summary.push(await writeBudgets());
  } catch (e) {
    errors.push(`市の予算: ${e instanceof Error ? e.message : String(e)}`);
  }
  try {
    // 契約の議案が可決されると、サイトの「市の工事」に載る（contracts.json）
    summary.push(await writeContracts());
  } catch (e) {
    errors.push(`市の契約: ${e instanceof Error ? e.message : String(e)}`);
  }
  try {
    // 指定管理者の議案が可決されると、サイトの「市の施設をまかせる相手」に載る（managers.json）
    summary.push(
      await writeManagers(async (url) => {
        await sleep(WAIT_MS);
        return fetchBytes(url);
      })
    );
  } catch (e) {
    errors.push(
      `施設をまかせる相手: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  try {
    // 条例の議案の要約ができると、サイトの「条例」に載る（ordinance-changes.json）
    summary.push(
      await writeOrdinanceChanges(async (url) => {
        await sleep(WAIT_MS);
        return fetchBytes(url);
      })
    );
  } catch (e) {
    errors.push(
      `議案で変わる条例: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  try {
    summary.push(await scrapeSchedule());
  } catch (e) {
    // 日程が読めなくても議案は取り込む（前回の schedule.json はそのまま残る）
    errors.push(`日程: ${e instanceof Error ? e.message : String(e)}`);
  }
  console.log(summary.join("\n"));
  if (errors.length > 0) {
    console.error(`読めなかった会期:\n${errors.join("\n")}`);
    process.exitCode = 1;
  }
}

/** 市会の日程のページから会期の期間と本会議の予定を読み、schedule.json に書く */
async function scrapeSchedule(): Promise<string> {
  await sleep(WAIT_MS);
  const past = parsePastPeriods(await fetchHtml(PAST_SCHEDULE_URL));
  await sleep(WAIT_MS);
  const upcoming = parseUpcomingSchedule(
    await fetchHtml(UPCOMING_SCHEDULE_URL)
  );
  // ページの形が変わって読めなくなったときに、前回の値を消さないよう止める
  if (Object.keys(past).length === 0) {
    throw new Error(`過去の会期が 1 つも読めません: ${PAST_SCHEDULE_URL}`);
  }
  const previous = await readFile(scheduleFile, "utf8")
    .then((s) => (JSON.parse(s) as ScheduleFile).periods)
    .catch(() => ({}));
  const data: ScheduleFile = {
    periods: mergePeriods(previous, past, upcoming),
    upcoming,
  };
  const changed = await writeIfChanged(scheduleFile, data);
  return `日程: 会期 ${Object.keys(data.periods).length}・予定 ${upcoming
    .map((u) => `${u.slug}（本会議 ${u.plenaries.length}）`)
    .join("・")}${changed ? " 更新" : ""}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
