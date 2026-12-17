/**
 * 議案カードの「反対した会派：…」などの一行（全会一致・賛否が無ければ何も出さない）。
 * 会派ごとの詳しい賛否は議案ページの「会派の賛否」にある
 */
export function OppositionNote({ note }: { note?: string | null }) {
  if (!note) return null;
  return (
    <p className="text-sm leading-relaxed text-mirai-text-secondary">{note}</p>
  );
}
