/** 読み上げる所の印。題名・あらまし・本文に付ける */
export const READ_ALOUD_ATTR = "data-read-aloud";

/**
 * 読まない所：ふりがな（同じ語を二度読まないため）、画面の読み上げから外した飾り、
 * 本文の中の大見出し（本文の先頭に題名と同じ h1 があり、題名はヘッダーで読む）、
 * 本文に差し込んだ案内（説明の詳しさの切り替えなど。data-read-aloud-skip を付ける）
 */
const SKIP_SELECTOR = `rt, rp, script, style, [aria-hidden='true'], [${READ_ALOUD_ATTR}] h1, [data-read-aloud-skip]`;

/** この中の文字は 1 行として読む（終わりで間を空ける） */
const BLOCK_SELECTOR =
  "p, li, h1, h2, h3, h4, h5, h6, th, td, dt, dd, blockquote, figcaption, pre";

/**
 * 印の付いた所から、読み上げる文を取り出す。
 * 見出し・段落・表のますなどの区切りは改行にする（splitForSpeech が行ごとに分ける）。
 */
export function collectReadAloudText(roots: Iterable<Element>): string {
  const lines: string[] = [];
  for (const root of roots) {
    let block: Element | null = null;
    let line = "";
    const walker = root.ownerDocument.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) =>
          node.parentElement?.closest(SKIP_SELECTOR)
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
      }
    );
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const nodeBlock = node.parentElement?.closest(BLOCK_SELECTOR) ?? root;
      if (nodeBlock !== block) {
        lines.push(line);
        line = "";
        block = nodeBlock;
      }
      line += node.textContent ?? "";
    }
    lines.push(line);
  }
  return lines.join("\n");
}
