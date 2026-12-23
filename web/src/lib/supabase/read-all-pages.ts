/** 1 回に読む行数 */
const PAGE = 1000;

type PageResult<T> = {
  data: T[] | null;
  /** 全部の行数（count を渡した問い合わせだけ） */
  count: number | null;
  error: { message: string } | null;
};

/**
 * 行を全部読む。並び（order）を決めた問い合わせを渡し、count は select の設定にそのまま渡すこと。
 *
 * 1 回目で全部の行数も受け取り、残りがあれば同時に読む（順番に読むと、DB までの往復の分だけ待つ）。
 * 1 回目に返ってきた行数を 1 回分とみなす（Data API の行数の上限が PAGE より小さくても飛ばさない）。
 * 行数が分からないときや足りないときは、続きを空になるまで順番に読む。
 *
 * 行数を聞くのは 1 回目だけ。聞きながら終わりより先を読むと、空ではなくエラー（416）になるため。
 */
export async function readAllPages<T>(
  fetchPage: (
    from: number,
    to: number,
    count?: "exact"
  ) => PromiseLike<PageResult<T>>
): Promise<T[]> {
  const read = async (from: number, size: number, count?: "exact") => {
    const page = await fetchPage(from, from + size - 1, count);
    if (page.error) {
      throw new Error(`Failed to read rows: ${page.error.message}`, {
        cause: page.error,
      });
    }
    return { data: page.data ?? [], count: page.count };
  };

  const { data: rows, count } = await read(0, PAGE, "exact");
  const size = rows.length;
  if (size === 0) return rows;

  if (typeof count === "number") {
    const starts: number[] = [];
    for (let from = size; from < count; from += size) starts.push(from);
    const rest = await Promise.all(starts.map((from) => read(from, size)));
    for (const { data } of rest) {
      rows.push(...data);
      // 途中のページが短ければ、その先は位置がずれるので順番に読み直す
      if (data.length < size) break;
    }
    // 1 回分ちょうどのときは、続きが無いことを確かめる（行数が少なく返っても落とさない）
    const maybeMore = size === PAGE && count <= PAGE;
    if (rows.length >= count && !maybeMore) return rows;
  }

  for (;;) {
    const { data } = await read(rows.length, PAGE);
    if (data.length === 0) return rows;
    rows.push(...data);
  }
}
