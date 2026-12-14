/**
 * PostgREST の `.single()` が「該当する行が無い」ときに返すエラーかどうか。
 * それ以外（通信の失敗・一時的な不調など）は「無い」と決めつけない。
 */
export function isRowNotFound(error: { code?: string } | null): boolean {
  return error?.code === "PGRST116";
}
