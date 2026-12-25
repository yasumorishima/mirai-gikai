/** 画面の「ことばの説明」の 1 項目から、言葉と説明の文を取り出す（ふりがなと「本文へ戻る」は除く） */
export function glossaryEntryOf(
  item: Element
): { term: string; text: string } | null {
  const copy = item.cloneNode(true) as Element;
  for (const el of copy.querySelectorAll("rt, rp, [data-read-aloud-skip]")) {
    el.remove();
  }
  const [, term, text] =
    /^([^：:]+)[：:]([\s\S]+)$/u.exec(copy.textContent?.trim() ?? "") ?? [];
  return term && text ? { term: term.trim(), text: text.trim() } : null;
}
