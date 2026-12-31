import { unstable_cache } from "next/cache";

const DAY = 86400;

/** 次の日本時間 0 時までの秒数（1 以上） */
export function secondsToMidnightInJapan(now: Date = new Date()): number {
  return DAY - (Math.floor(now.getTime() / 1000 + 9 * 3600) % DAY);
}

/** ためるページを、この秒数がたったら作り直させる（ページの中でいちばん短いものが効く） */
export async function keepPageFor(seconds: number) {
  await unstable_cache(async () => 1, ["keep-page-for"], {
    revalidate: seconds,
  })();
}

/**
 * 読めなくて欄を省いたとき用。ページごとためると、欄が欠けたまま残るので、すぐ作り直させる
 */
export const retrySoon = () => keepPageFor(60);
