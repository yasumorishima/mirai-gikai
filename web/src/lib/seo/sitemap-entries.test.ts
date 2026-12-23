import { describe, expect, it } from "vitest";
import { buildSitemapEntries } from "./sitemap-entries";

const now = new Date("2026-12-15T00:00:00Z");

describe("buildSitemapEntries", () => {
  it("本番のアドレスで書き、末尾の / は重ねない", () => {
    const entries = buildSitemapEntries(
      "https://example.jp/",
      {
        bills: [
          {
            id: "b1",
            updated_at: "2026-12-01T00:00:00Z",
            council_session_id: null,
          },
        ],
        sessions: [],
      },
      now
    );
    expect(entries.map((e) => e.url)).toEqual([
      "https://example.jp/",
      "https://example.jp/bills/b1",
    ]);
  });

  it("公開した議案がある定例会だけ載せ、更新日はその回の議案の最新にする", () => {
    const entries = buildSitemapEntries(
      "https://example.jp",
      {
        bills: [
          {
            id: "b1",
            updated_at: "2026-12-01T00:00:00Z",
            council_session_id: "s1",
          },
          {
            id: "b2",
            updated_at: "2026-12-10T00:00:00Z",
            council_session_id: "s1",
          },
        ],
        sessions: [
          { id: "s1", slug: "r08-4" },
          { id: "s2", slug: "r08-3" },
          { id: "s3", slug: null },
        ],
      },
      now
    );
    const sessionEntries = entries.filter((e) => e.url.includes("/sessions/"));
    expect(sessionEntries).toEqual([
      {
        url: "https://example.jp/sessions/r08-4/bills",
        lastModified: new Date("2026-12-10T00:00:00Z"),
        changeFrequency: "weekly",
        priority: 0.9,
      },
    ]);
  });

  it("トップの更新日は渡した今の時刻", () => {
    const [top] = buildSitemapEntries(
      "https://example.jp",
      { bills: [], sessions: [] },
      now
    );
    expect(top).toMatchObject({
      url: "https://example.jp/",
      lastModified: now,
    });
  });

  it("そのほかのページも、本番のアドレスで載せる", () => {
    const entries = buildSitemapEntries(
      "https://example.jp",
      { bills: [], sessions: [], pages: ["/schedule"] },
      now
    );
    expect(entries.map((e) => e.url)).toContain("https://example.jp/schedule");
  });
});
