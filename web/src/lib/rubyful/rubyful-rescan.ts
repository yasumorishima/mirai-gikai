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

const KANJI = /\p{Script=Han}/u;

/** main に漢字があるのに、ふりがなが 1 つも付いていないか */
export function lacksRuby(doc: Document = document): boolean {
  const main = doc.querySelector("main");
  return (
    main !== null &&
    main.querySelector(RUBY_RESULT) === null &&
    KANJI.test(main.textContent ?? "")
  );
}

const RETRY_MS = 1500;
const MAX_RETRIES = 5;

/**
 * ふりがなの返事を待つうちに次の画面へ移ると、返事は前の画面と一緒に捨てられ、
 * 新しい画面には付かないままになる。画面ごとに何回かまで、付いていなければ
 * 見直しを頼む（つながらないときに、ずっと頼み続けないように）
 */
export function watchMissingRuby(isActive: () => boolean): () => void {
  let page = "";
  let retries = 0;
  const timer = window.setInterval(() => {
    const now = window.location.pathname + window.location.search;
    if (now !== page) {
      page = now;
      retries = 0;
    }
    if (retries >= MAX_RETRIES || !isActive() || !lacksRuby()) return;
    retries++;
    requestRubyRescan();
  }, RETRY_MS);
  return () => window.clearInterval(timer);
}

/** どの漢字にもふりがなが付いているか（一部だけ付いた要素・漢字の無い要素は false） */
export function isFullyAnnotated(element: Element): boolean {
  if (!element.querySelector(RUBY_RESULT)) return false;
  const rest = element.cloneNode(true) as Element;
  for (const ruby of rest.querySelectorAll("ruby")) ruby.remove();
  return !KANJI.test(rest.textContent ?? "");
}

/** ふりがなを全部付けて、字の間も詰め終えた要素の中身 */
let finishedContents: ReadonlySet<string> = new Set();

/**
 * 字の間を詰めると要素の中身が変わり、Rubyful は「まだ付けていない」と見て
 * 次の見直しで（ふりがなごと）また問い合わせてしまう。詰めたあとの中身を
 * 覚えておき、同じ中身なら問い合わせずに済ませる（createBatchRubyFetch）
 */
export function rememberFinishedContents(elements: Iterable<Element>): void {
  const contents = new Set<string>();
  for (const element of elements) {
    if (isFullyAnnotated(element)) contents.add(element.innerHTML);
  }
  finishedContents = contents;
}

export function isFinishedContent(html: string): boolean {
  return finishedContents.has(html);
}
