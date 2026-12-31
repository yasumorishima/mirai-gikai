import "server-only";
import { connection } from "next/server";
// 市会の日程のページから毎日取り込んでいる事実（日付・時刻・議事名）。
// リポジトリの JSON をそのまま読む（取り込みの PR を merge するとサイトも作り直される）
import schedule from "../../../../../../data/yokohama/schedule.json";
import type { UpcomingSession } from "../../shared/utils/council-schedule";

/**
 * 今の回・次の回の本会議の予定。
 * 「今日」で済んだ日・終わった回を分けるので、ビルドした日に固まらないようリクエストごとに描く
 */
export async function getUpcomingSessions(): Promise<UpcomingSession[]> {
  await connection();
  return readUpcomingSessions();
}

/** ためるページ用。使う側が、そばに UntilMidnight を置いて、日が変わったら作り直させる */
export function readUpcomingSessions(): UpcomingSession[] {
  return (schedule as { upcoming?: UpcomingSession[] }).upcoming ?? [];
}
