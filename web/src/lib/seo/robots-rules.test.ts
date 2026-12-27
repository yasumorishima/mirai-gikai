import { describe, expect, it } from "vitest";
import { NO_CRAWL_PATTERNS } from "./crawl-rules";
import { AI_CRAWLERS, buildRobots } from "./robots-rules";

describe("buildRobots", () => {
  const robots = buildRobots("https://example.jp/");

  it("一覧にある AI のクローラーは、どのページも断る", () => {
    expect(robots.rules).toContainEqual({
      userAgent: AI_CRAWLERS,
      disallow: "/",
    });
    expect(AI_CRAWLERS).toContain("ClaudeBot");
    expect(AI_CRAWLERS).toContain("GPTBot");
  });

  it("リンクを送ったときの題と絵を出す仕組みは断らない", () => {
    expect(AI_CRAWLERS).not.toContain("facebookexternalhit");
  });

  it("ほかには、下書き・API・部品の見本と、条件の組み合わせだけを除く", () => {
    expect(robots.rules).toContainEqual({
      userAgent: "*",
      allow: "/",
      disallow: ["/preview/", "/api/", "/dev/", ...NO_CRAWL_PATTERNS],
    });
  });

  it("本番のサイトマップを知らせる", () => {
    expect(robots.sitemap).toBe("https://example.jp/sitemap.xml");
  });
});
