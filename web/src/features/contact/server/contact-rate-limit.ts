const RATE_LIMIT = 5; // 1 時間あたり
const RATE_WINDOW_MS = 60 * 60 * 1000;

// デプロイ単位の簡易な回数制限（南高 OB 会サイトの /api/feedback と同じ方式）。
// サーバーレスのインスタンスごとに数えるため厳密ではないが、連続送信の歯止めにはなる。
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function isContactRateLimited(
  key: string,
  now: number = Date.now()
): boolean {
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

/** テスト用：回数制限の記録を消す */
export function resetContactRateLimit(): void {
  rateLimitMap.clear();
}
