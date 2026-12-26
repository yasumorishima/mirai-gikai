import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { routes } from "./routes";

/**
 * app/ ディレクトリの page.tsx を再帰走査し、
 * ルートグループ (main) を除去した有効ルートパターンを返す。
 */
function collectAppRoutes(appDir: string): string[] {
  const results: string[] = [];

  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name === "page.tsx") {
        const rel = path.relative(appDir, dir).split(path.sep).join("/");
        // ルートグループ除去: (main) など
        const route =
          `/${rel.replace(/\([^)]+\)\/?/g, "")}`.replace(/\/+$/, "") || "/";
        results.push(route);
      }
    }
  }

  walk(appDir);
  return results.sort();
}

/**
 * routes オブジェクトの各関数を呼び出し、
 * 動的セグメントを [param] に正規化したパターンを返す。
 * preview ルートは /preview/ を除去して本体ルートに統合する。
 */
function collectDefinedRoutes(): string[] {
  const patterns: string[] = [];

  for (const [, fn] of Object.entries(routes)) {
    const routeFn = fn as (...args: string[]) => string;
    const args = Array.from(
      { length: routeFn.length },
      (_, i) => `__PARAM_${i}__`
    );
    const result = routeFn(...args);
    // クエリ（?）とページ内の場所（#）は、ページの対応に関係しない
    const withoutQuery = result.split(/[?#]/)[0];
    // ダミー引数 → [param] に変換
    const normalized = withoutQuery.replace(/__PARAM_\d+__/g, "[param]");
    if (!patterns.includes(normalized)) {
      patterns.push(normalized);
    }
  }

  return patterns.sort();
}

/**
 * app/ のルートパターンを正規化 (動的セグメント [xxx] → [param])
 */
function normalizeAppRoute(route: string): string {
  return route.replace(/\[[^\]]+\]/g, "[param]");
}

describe("routes", () => {
  const appDir = path.resolve(__dirname, "../app");
  const appRoutes = collectAppRoutes(appDir);
  const definedRoutes = collectDefinedRoutes();

  // app/ の正規化済みルート (/api, /dev, /preview を除外)
  // /preview ルートは本体ルートと同じ page.tsx を共有するため除外
  const normalizedAppRoutes = appRoutes
    .filter(
      (r) =>
        !r.startsWith("/api") &&
        !r.startsWith("/dev") &&
        !r.startsWith("/preview")
    )
    .map(normalizeAppRoute)
    .sort();

  // routes.ts の正規化済みルート（preview は本体パスに統合）
  const normalizedDefinedRoutes = [
    ...new Set(
      definedRoutes.map((r) => normalizeAppRoute(r.replace(/^\/preview/, "")))
    ),
  ].sort();

  it("routes.ts の全ルートが app/ 内の page.tsx に対応している", () => {
    const missing = normalizedDefinedRoutes.filter(
      (r) => !normalizedAppRoutes.includes(r)
    );
    if (missing.length > 0) {
      expect.fail(
        `routes.ts に定義されているが page.tsx が存在しないルート:\n${missing.map((r) => `  - ${r}`).join("\n")}`
      );
    }
  });

  it("app/ 内の全 page.tsx が routes.ts に定義されている", () => {
    const missing = normalizedAppRoutes.filter(
      (r) => !normalizedDefinedRoutes.includes(r)
    );
    if (missing.length > 0) {
      expect.fail(
        `page.tsx が存在するが routes.ts に未定義のルート:\n${missing.map((r) => `  - ${r}`).join("\n")}`
      );
    }
  });

  it("区で探すの URL は区の名前をそのまま符号にする", () => {
    expect(routes.searchByWard("保土ケ谷区")).toBe(
      `/search?ward=${encodeURIComponent("保土ケ谷区")}`
    );
  });

  it("探した結果のページの住所を作る（1 ページ目は page を付けない）", () => {
    expect(routes.searchPage({ q: "保育 料金" }, 2)).toBe(
      `/search?q=${encodeURIComponent("保育 料金")}&page=2#results`
    );
    expect(routes.searchPage({ tag: "abc" }, 1)).toBe(
      "/search?tag=abc#results"
    );
    expect(routes.searchPage({ tag: "abc" }, 1, true)).toBe(
      "/search?tag=abc&all=1#results"
    );
  });

  it("定例会の議案を結果で絞る", () => {
    expect(routes.sessionBillsByResult("r08-4", "不採択")).toBe(
      `/sessions/r08-4/bills?result=${encodeURIComponent("不採択")}#session-bills`
    );
  });

  it("定例会の議案を、会派が結果と違う側だったもので絞る", () => {
    expect(routes.sessionBillsByFaction("r08-4", "日本共産党")).toBe(
      `/sessions/r08-4/bills?faction=${encodeURIComponent("日本共産党")}#session-bills`
    );
  });

  it("請願は、テーマか結果と年で絞った住所を作る", () => {
    expect(routes.petitionsBy({ result: "採択", year: 2025 })).toBe(
      `/petitions?result=${encodeURIComponent("採択")}&year=2025#petitions-list`
    );
    expect(routes.petitionsBy({})).toBe("/petitions#petitions-list");
  });

  it("言葉で探した結果へのリンクは、言葉を URL に使える形にする", () => {
    expect(routes.searchByWord("保育 A&B")).toBe(
      `/search?q=${encodeURIComponent("保育 A&B")}`
    );
  });

  it("条件を組み合わせて探す（順はいつも同じ・無い条件は付けない）", () => {
    expect(routes.searchBy({})).toBe("/search");
    expect(
      routes.searchFiltered({
        year: 2026,
        result: "split",
        q: "保育 A&B",
        ward: undefined,
      })
    ).toBe(
      `/search?q=${encodeURIComponent("保育 A&B")}&result=split&year=2026#bill-filters`
    );
  });

  it("区・テーマで探すときは年でも絞れる", () => {
    expect(routes.searchByTag("t")).toBe("/search?tag=t");
    expect(routes.searchByTag("t", 2026)).toBe("/search?tag=t&year=2026");
    expect(routes.searchPage({ tag: "t", year: 2026 }, 2)).toBe(
      "/search?tag=t&year=2026&page=2#results"
    );
    expect(routes.placeOnMap("market")).toBe("/places?place=market#city-map");
    expect(routes.city3d()).toBe("/places/city");
    expect(routes.city3d({ place: "market" })).toBe(
      "/places/city?place=market"
    );
    expect(routes.city3d({ place: "market", whole: "1" })).toBe(
      "/places/city?place=market&whole=1"
    );
    expect(routes.searchByWard("a", 2026)).toBe("/search?ward=a&year=2026");
    expect(routes.searchPage({ year: 2026, ward: "a" }, 2)).toBe(
      "/search?ward=a&year=2026&page=2#results"
    );
  });
});
