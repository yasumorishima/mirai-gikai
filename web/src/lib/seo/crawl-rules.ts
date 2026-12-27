/**
 * クローラー（検索や AI がページを集める自動の仕組み）に、たどらせない住所の決まり。
 *
 * 条件の組み合わせは数がとても多く、中身も重なる。1 回ごとにサーバーで作るので、
 * 全部たどられると無料枠を使い切り、サイトが止まる。議案のページはサイトマップから見つかる。
 * 条件 1 つの一覧（テーマ・区など）は数が決まっているので、たどってよい。
 */
export const NO_CRAWL_PATTERNS = [
  // 言葉で探した結果
  "/*?q=",
  // 条件を 2 つ以上重ねたもの（2 ページ目からも入る）
  "/search?*&",
  "/petitions?*&",
  // 同じ一覧を、結果・会派で絞っただけのもの
  "/sessions/*/bills?",
  // 中身は同じで、どの議案のことかを引き継ぐだけのもの
  "/contact?",
] as const;

/** robots.txt の書き方（* は何文字でも）を、住所の初めからの照合に直す */
const NO_CRAWL_REGEXPS = NO_CRAWL_PATTERNS.map(
  (pattern) =>
    new RegExp(
      `^${pattern
        .split("*")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*")}`
    )
);

/** クローラーにたどらせないリンクに付ける rel。たどってよければ undefined */
export function crawlRel(href: string): "nofollow" | undefined {
  const [address] = href.split("#");
  return NO_CRAWL_REGEXPS.some((re) => re.test(address))
    ? "nofollow"
    : undefined;
}
