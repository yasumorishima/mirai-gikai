// 作るのが重いので、1 つを使い回す
const FORMAT = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

/**
 * 日付を日本時間で「2026年2月12日」の形にする。サイトの中の日付はこの形にそろえる
 * （読み上げでもそのまま日付として読まれる）。
 * サーバー（UTC）で描画しても、日本時間 0 時の日付が前の日にならない。
 */
export function formatDateJa(dateString: string): string {
  const parts = FORMAT.formatToParts(new Date(dateString));
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}年${part("month")}月${part("day")}日`;
}
