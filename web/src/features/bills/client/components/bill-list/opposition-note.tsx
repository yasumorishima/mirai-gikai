import { Fragment } from "react";

/**
 * 議案カードの「反対した会派：…」などの一行（全会一致・賛否が無ければ何も出さない）。
 * 会派ごとの詳しい賛否は議案ページの「どう決まったか」にある
 */
export function OppositionNote({ note }: { note?: string | null }) {
  if (!note) return null;
  return (
    // 会派の名前の途中で折らない（区切りの「：」「、」の後ろで折る。入りきらない長い名前だけは途中で折れる）
    <p className="text-sm leading-relaxed text-mirai-text-secondary break-keep wrap-anywhere">
      {note.split(/(?<=[：、])/).map((part) => (
        <Fragment key={part}>
          {part}
          <wbr />
        </Fragment>
      ))}
    </p>
  );
}
