/**
 * Next.js cache tags for revalidation
 */
export const CACHE_TAGS = {
  BILLS: "bills",
  COUNCIL_SESSIONS: "council-sessions",
  DIET_SESSIONS: "diet-sessions",
  INTERVIEW_CONFIGS: "interview-configs",
} as const;

/**
 * データベースから読んだものと、議案のページをためておく秒数（7 日）。
 * データベースが変わるのは同期（sync_neon.yml）のときだけで、そのとき /api/revalidate が
 * すぐ捨てるので、長くためてよい。短くすると、変わっていないものを作り直すだけの
 * 計算が増える（Vercel の計算時間には無料の上限がある）
 */
export const DATA_CACHE_SECONDS = 7 * 24 * 60 * 60;

/**
 * 公開ごとに変わる印。ためたものは公開をまたいで残るので、データだけでなくコード（言い換えの表・
 * 並べ方・文の作り方）でも中身が変わるものは、名前にこれを足して公開のたびに作り直す
 */
export const CODE_VERSION = process.env.CODE_VERSION ?? "";

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

export const ALL_CACHE_TAGS = Object.values(CACHE_TAGS);
