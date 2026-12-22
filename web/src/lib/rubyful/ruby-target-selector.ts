/** ふりがなを付ける文の入れ物（main の中のこれらの要素） */
const RUBY_TARGET_TAGS = "p,h1,h2,h3,h4,h5,h6,li,td,th,span,a";

/**
 * Rubyful V2 に渡す、ふりがなを付ける要素の選び方。
 *
 * Rubyful は選んだ要素を 1 つずつ外のサービスに問い合わせ、全部の返事が
 * そろってから一度に付ける。入れ物の中の入れ物まで選ぶと、外側を付けた
 * 時点で中は書き換わるのに問い合わせだけ増え（トップで 580 件のうち 432 件）、
 * 返事を待ちきれずに 1 つも付かなかった。そこで、ほかの入れ物の中に無い
 * 外側の要素だけを選ぶ（中の文は外側と一緒に付く）。
 * lang の付いた所（いろいろな言葉での案内）は、中国語などの漢字に日本語の
 * ふりがなが付いてしまうので選ばない。
 * `:is()` を使えないブラウザでは、これまでどおりすべてを選ぶ。
 */
export function rubyTargetSelector(supportsIs: boolean): string {
  if (!supportsIs) {
    return RUBY_TARGET_TAGS.split(",")
      .map((tag) => `main ${tag}`)
      .join(", ");
  }
  return `main :is(${RUBY_TARGET_TAGS}):not(:is(${RUBY_TARGET_TAGS}) *, main [lang], main [lang] *)`;
}
