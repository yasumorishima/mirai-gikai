/**
 * Rubyful V2 の見直しを助ける。
 *
 * Rubyful は問い合わせの途中に起きた変化（遅れて届いた天気の帯・切り替えた
 * 文など）を捨てる。選ぶのを外側の要素だけにしたので、Rubyful が自分で
 * ふりがなを書き込んでも見直しが起きない。そこで、書き込んだ直後に main の
 * 直下へ空の span を一瞬置き、全体を見直させる（空なので問い合わせは増えない）。
 */

const RUBY_RESULT = "rt.rubyful-rt";

/** この変化が、Rubyful がふりがなを書き込んだものか */
export function addsRubyResult(record: MutationRecord): boolean {
  return Array.from(record.addedNodes).some(
    (node) =>
      node instanceof Element &&
      (node.matches(RUBY_RESULT) || node.querySelector(RUBY_RESULT) !== null)
  );
}

/** Rubyful に、main の中を見直させる */
export function requestRubyRescan(doc: Document = document): void {
  const main = doc.querySelector("main");
  if (!main) return;
  const marker = doc.createElement("span");
  marker.hidden = true;
  main.append(marker);
  // Rubyful が気づくまで（次の見張りの知らせまで）置いてから外す
  window.setTimeout(() => marker.remove(), 0);
}

/**
 * 字の間を詰めると要素の中身が変わり、Rubyful は「まだ付けていない」と見て
 * 次の見直しで（ふりがなごと）また問い合わせてしまう。詰めたあとの中身を、
 * 付けたときの中身として覚え直させる
 */
export function rememberTightenedContent(
  processed: Map<Element, string> | undefined
): void {
  if (!processed) return;
  for (const [element, html] of processed) {
    if (element.isConnected && element.innerHTML !== html) {
      processed.set(element, element.innerHTML);
    }
  }
}

/** 起動している Rubyful の「付けた要素」の控え（無ければ undefined） */
export function rubyfulProcessedElements(): Map<Element, string> | undefined {
  try {
    const processed = window.RubyfulV2?.getInstance?.()?.processedElements;
    return processed instanceof Map ? processed : undefined;
  } catch {
    return undefined;
  }
}
