/**
 * 横浜市会「賛否一覧」（会派別）の PDF から、議案ごとの会派の賛否を取り込む（令和2年第3回定例会から）。
 *
 *   pnpm --filter @mirai-gikai/yokohama-data scrape-votes          # まだ読んでいない PDF だけ
 *   pnpm --filter @mirai-gikai/yokohama-data scrape-votes -- --all # 全部読み直す
 *
 * 書き出し先：data/yokohama/votes/<slug>.json（事実だけ。PDF そのものは入れない）
 * 市のサーバーに負担をかけないよう、1 本ずつ間を空けて取りに行く。
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeBillVotes } from "./bill-votes";
import { parseVoteIndex } from "./parse-votes";
import {
  fetchBytes,
  fetchHtml,
  repoRoot,
  sleep,
  WAIT_MS,
  writeIfChanged,
} from "./scrape";
import { writeSessionResults } from "./session-results";
import type { VoteFile } from "./types";
import { parseVotePdf } from "./votes-pdf";

export const VOTE_INDEX_URL =
  "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/kaihabetsu.html";
const votesDir = path.join(repoRoot, "data/yokohama/votes");

async function readVoteFile(slug: string): Promise<VoteFile> {
  try {
    const text = await readFile(path.join(votesDir, `${slug}.json`), "utf8");
    return JSON.parse(text) as VoteFile;
  } catch (e) {
    // まだ無いときだけ空から始める（壊れた JSON を空で上書きしない）
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      return { slug, sources: [], votes: [] };
    }
    throw e;
  }
}

/** 会期ごとに、読んだ PDF の結果を足して議決の日の順に並べ直す */
export function mergeVoteFile(
  prev: VoteFile,
  link: { date: string; url: string },
  rows: VoteFile["votes"]
): VoteFile {
  const sources = [
    ...prev.sources.filter((s) => s.url !== link.url),
    { date: link.date, url: link.url },
  ].sort((a, b) => a.date.localeCompare(b.date) || a.url.localeCompare(b.url));
  const order = new Map(sources.map((s, i) => [s.url, i]));
  const votes = [
    ...prev.votes.filter((v) => v.sourceUrl !== link.url),
    ...rows,
  ].sort(
    (a, b) => (order.get(a.sourceUrl) ?? 0) - (order.get(b.sourceUrl) ?? 0)
  );
  return { slug: prev.slug, sources, votes };
}

async function main() {
  const all = process.argv.includes("--all");
  const links = parseVoteIndex(await fetchHtml(VOTE_INDEX_URL), VOTE_INDEX_URL);
  if (links.length === 0) {
    throw new Error(
      `賛否一覧の PDF が 1 本も見つかりません: ${VOTE_INDEX_URL}`
    );
  }
  const files = new Map<string, VoteFile>();
  const summary: string[] = [];
  const errors: string[] = [];
  for (const link of links) {
    const file = files.get(link.slug) ?? (await readVoteFile(link.slug));
    files.set(link.slug, file);
    if (!all && file.sources.some((s) => s.url === link.url)) continue;
    await sleep(WAIT_MS);
    try {
      const pdf = await parseVotePdf(await fetchBytes(link.url));
      const date = link.date ?? pdf.date;
      if (!date) throw new Error("議決の日が分かりません");
      const rows = pdf.rows;
      // 議長の辞職の許可だけの日など、議案の行が無い PDF もある（読んだことは sources に残す）
      files.set(
        link.slug,
        mergeVoteFile(
          file,
          { date, url: link.url },
          rows.map((r) => ({ ...r, date, sourceUrl: link.url }))
        )
      );
      summary.push(`${link.slug} ${date}: ${rows.length} 行`);
    } catch (e) {
      // 1 本読めなくても、ほかの PDF は取り込む（前回の JSON はそのまま残る）
      errors.push(
        `${link.slug} ${link.date ?? "日付なし"} ${link.url}: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }
  for (const [slug, file] of files) {
    if (file.sources.length === 0) continue;
    await writeIfChanged(path.join(votesDir, `${slug}.json`), file);
  }
  if (summary.length === 0) summary.push("新しい PDF はありません");
  // 議案ごとの対応（サイトが読む bill-votes.json）も作り直す
  summary.push(await writeBillVotes());
  // 定例会ごとの結果のまとめ（会期のページと賛否から。サイトが読む session-results.json）
  summary.push(await writeSessionResults());
  console.log(summary.join("\n"));
  if (errors.length > 0) {
    console.error(`読めなかった PDF:\n${errors.join("\n")}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
