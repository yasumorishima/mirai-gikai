import { todayInJapan } from "@/features/council-sessions/shared/utils/session-period";
import {
  keepPageFor,
  secondsToMidnightInJapan,
} from "@/lib/refresh-at-midnight";
import { RefreshIfOld } from "./refresh-if-old";

/**
 * 「あと◯日」など、今日の日付で変わる表示のそばに置く。
 * ためたページを日本時間 0 時に作り直させ、前の日の分を開いた人には新しい分を読み直す
 */
export async function UntilMidnight() {
  await keepPageFor(secondsToMidnightInJapan());
  return <RefreshIfOld madeOn={todayInJapan()} />;
}
