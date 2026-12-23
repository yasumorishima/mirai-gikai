import { describe, expect, it } from "vitest";
import { readAllPages } from "./read-all-pages";

/** 0 から total-1 までの行を持つ表。limit は 1 回に返す行数の上限 */
function table(
  total: number,
  { limit = 1000, withCount = true }: { limit?: number; withCount?: boolean }
) {
  const calls: number[] = [];
  const all = Array.from({ length: total }, (_, i) => i);
  const fetchPage = async (from: number, to: number, count?: "exact") => {
    calls.push(from);
    // 行数を聞きながら終わりより先を読むと、Data API はエラーを返す
    if (count && from > total) {
      return { data: null, count: null, error: { message: "416" } };
    }
    return {
      data: all.slice(from, Math.min(to + 1, from + limit)),
      count: count && withCount ? total : null,
      error: null,
    };
  };
  return { all, calls, fetchPage };
}

describe("readAllPages", () => {
  it("1 回で足りるときは、1 回しか読まない", async () => {
    const t = table(756, {});
    expect(await readAllPages(t.fetchPage)).toEqual(t.all);
    expect(t.calls).toEqual([0]);
  });

  it("ちょうど 1 回分のときは、続きが無いことを確かめる", async () => {
    const t = table(1000, {});
    expect(await readAllPages(t.fetchPage)).toEqual(t.all);
    expect(t.calls).toEqual([0, 1000]);
  });

  it("行数が 1 回分までしか返らなくても、落とさない", async () => {
    const t = table(1500, {});
    const rows = await readAllPages(async (from, to, count) => {
      const page = await t.fetchPage(from, to, count);
      return { ...page, count: page.count && page.data?.length ? 1000 : null };
    });
    expect(rows).toEqual(t.all);
  });

  it("残りは同時に読む", async () => {
    const t = table(2946, {});
    let running = 0;
    let most = 0;
    await readAllPages(async (from, to, count) => {
      most = Math.max(most, ++running);
      await new Promise((done) => setTimeout(done, 5));
      running--;
      return t.fetchPage(from, to, count);
    });
    expect(most).toBe(2);
  });

  it("読む途中で行が減っても、失敗しない", async () => {
    const before = table(2001, {});
    const after = table(1999, {});
    const rows = await readAllPages((from, to, count) =>
      (from === 0 ? before : after).fetchPage(from, to, count)
    );
    expect(rows).toEqual(after.all);
  });

  it("残りがあれば、順番どおりにつなぐ", async () => {
    const t = table(2946, {});
    expect(await readAllPages(t.fetchPage)).toEqual(t.all);
    expect(t.calls).toEqual([0, 1000, 2000]);
  });

  it("行数の上限が小さくても、飛ばさない", async () => {
    const t = table(250, { limit: 100 });
    expect(await readAllPages(t.fetchPage)).toEqual(t.all);
    expect(t.calls).toEqual([0, 100, 200]);
  });

  it("行数が分からなければ、空になるまで読む", async () => {
    const t = table(1500, { withCount: false });
    expect(await readAllPages(t.fetchPage)).toEqual(t.all);
    expect(t.calls).toEqual([0, 1000, 1500]);
  });

  it("途中のページが短ければ、続きを順番に読み直す", async () => {
    const t = table(250, { limit: 100 });
    let shortened = false;
    const rows = await readAllPages(async (from, to, count) => {
      const page = await t.fetchPage(from, to, count);
      if (from !== 100 || shortened) return page;
      shortened = true;
      return { ...page, data: page.data?.slice(0, 40) ?? null };
    });
    expect(rows).toEqual(t.all);
  });

  it("1 件も無ければ空", async () => {
    expect(await readAllPages(table(0, {}).fetchPage)).toEqual([]);
  });

  it("読めなければ投げる（途中までの行を返さない）", async () => {
    const t = table(1500, {});
    await expect(
      readAllPages(async (from, to, count) =>
        from === 0
          ? t.fetchPage(from, to, count)
          : { data: null, count: null, error: { message: "timeout" } }
      )
    ).rejects.toThrow("timeout");
  });
});
