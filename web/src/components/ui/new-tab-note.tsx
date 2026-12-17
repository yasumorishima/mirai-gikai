/**
 * 新しいタブで開くリンクの中に置き、読み上げで「新しいタブで開きます」と知らせる。
 * 目では見えない（外部リンクの絵がある所は、絵で分かる）。
 */
export function NewTabNote() {
  return <span className="sr-only">（新しいタブで開きます）</span>;
}
