import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DATA_CACHE_SECONDS } from "./cache-tags";
import { secondsToMidnightInJapan } from "./refresh-at-midnight";

describe("secondsToMidnightInJapan", () => {
  it("日本時間の 0 時までの秒数を返す", () => {
    expect(
      secondsToMidnightInJapan(new Date("2026-12-31T23:59:59+09:00"))
    ).toBe(1);
    expect(
      secondsToMidnightInJapan(new Date("2026-12-31T12:00:00+09:00"))
    ).toBe(43200);
  });

  it("ちょうど 0 時なら、まる 1 日", () => {
    expect(
      secondsToMidnightInJapan(new Date("2027-01-01T00:00:00+09:00"))
    ).toBe(86400);
  });
});

describe("議案のページをためる秒数", () => {
  // Next.js の決まりで、ページの revalidate は数字で書くしかない
  it.each([
    "page.tsx",
    "detail/page.tsx",
  ])("%s が DATA_CACHE_SECONDS と同じ", (file) => {
    const source = readFileSync(
      new URL(`../app/(main)/bills/[id]/${file}`, import.meta.url),
      "utf8"
    );
    expect(source).toContain(
      `export const revalidate = ${DATA_CACHE_SECONDS};`
    );
  });
});
