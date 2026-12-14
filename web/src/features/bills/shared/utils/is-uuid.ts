const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 議案の ID（UUID）の形かどうか。
 * 形が違う ID（打ち間違い・古い URL）は DB に問い合わせず「見つからない」にする。
 */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
