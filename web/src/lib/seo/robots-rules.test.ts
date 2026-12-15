import { describe, expect, it } from "vitest";
import { buildRobots } from "./robots-rules";

describe("buildRobots", () => {
  it("下書き・API・部品の見本を除き、本番のサイトマップを知らせる", () => {
    expect(buildRobots("https://example.jp/")).toEqual({
      rules: {
        userAgent: "*",
        allow: "/",
        disallow: ["/preview/", "/api/", "/dev/"],
      },
      sitemap: "https://example.jp/sitemap.xml",
    });
  });
});
