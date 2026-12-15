export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

/**
 * 日付を日本時間でドット区切り形式でフォーマット (例: 2025.10.1)
 * タイムゾーンを Asia/Tokyo に固定してゼロ埋めなし。
 * サーバー（UTC）で描画しても、日本時間 0 時の日付が前の日にならない。
 */
export function formatDateWithDots(dateString: string): string {
  const [year, month, day] = formatDateJST(dateString).split("/").map(Number);
  return `${year}.${month}.${day}`;
}

/**
 * 日付を日本時間でスラッシュ区切り形式でフォーマット (例: 2026/02/12)
 * タイムゾーンを Asia/Tokyo に固定してゼロ埋めあり
 */
export function formatDateJST(dateString: string): string {
  const date = new Date(dateString);
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}/${month}/${day}`;
}

/**
 * 日本時間の現在時刻を返す
 */
export function getJapanTime(): Date {
  return new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Tokyo" })
  );
}
