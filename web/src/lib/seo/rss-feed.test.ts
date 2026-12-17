import { describe, expect, it } from "vitest";
import { buildRssFeed, escapeXml } from "./rss-feed";

const feed = {
  baseUrl: "https://example.com/",
  title: "みらい議会＠横浜市",
  description: "新しく要約を載せた議案",
  feedPath: "/feed.xml",
  now: new Date("2026-12-17T00:00:00Z"),
};

describe("escapeXml", () => {
  it("XML の記号を置き換え、使えない制御文字を消す", () => {
    expect(escapeXml(`A&B <c> "d" 'e'\u0001`)).toBe(
      "A&amp;B &lt;c&gt; &quot;d&quot; &apos;e&apos;"
    );
  });
});

describe("buildRssFeed", () => {
  it("議案を item にし、URL は本番のアドレスで書く", () => {
    const xml = buildRssFeed({
      ...feed,
      items: [
        {
          path: "/bills/abc",
          title: "公園の使い方を変える",
          description: "使える時間を<延ばす>",
          date: "2026-11-30T00:00:00+09:00",
        },
      ],
    });
    expect(xml).toContain("<title>公園の使い方を変える</title>");
    expect(xml).toContain("<link>https://example.com/bills/abc</link>");
    expect(xml).toContain(
      '<guid isPermaLink="true">https://example.com/bills/abc</guid>'
    );
    expect(xml).toContain("使える時間を&lt;延ばす&gt;");
    expect(xml).toContain("<pubDate>Sun, 29 Nov 2026 15:00:00 GMT</pubDate>");
    expect(xml).toContain(
      '<atom:link href="https://example.com/feed.xml" rel="self"'
    );
    expect(xml).toContain("<language>ja</language>");
  });

  it("日付が無い・読めない議案は pubDate を書かない。議案が無くても形は保つ", () => {
    const xml = buildRssFeed({
      ...feed,
      items: [
        { path: "/bills/a", title: "a", description: "", date: null },
        { path: "/bills/b", title: "b", description: "", date: "不明" },
      ],
    });
    expect(xml).not.toContain("<pubDate>");
    const empty = buildRssFeed({ ...feed, items: [] });
    expect(empty).not.toContain("<item>");
    expect(empty).toContain("</channel>");
  });
});
