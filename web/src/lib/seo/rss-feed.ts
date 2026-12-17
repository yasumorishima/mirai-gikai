export type RssFeedItem = {
  /** 議案のページのパス（/bills/...） */
  path: string;
  title: string;
  description: string;
  /** 議案が出された日（ISO の日時。無ければ載せない） */
  date: string | null;
};

export type RssFeed = {
  baseUrl: string;
  title: string;
  description: string;
  /** フィード自身のパス（/feed.xml） */
  feedPath: string;
  items: RssFeedItem[];
  now: Date;
};

/** XML の中に書けない文字を置き換える（制御文字は消す） */
export function escapeXml(text: string): string {
  return (
    text
      // biome-ignore lint/suspicious/noControlCharactersInRegex: XML 1.0 で使えない制御文字を消すため
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
  );
}

/**
 * RSS 2.0 の中身を作る。
 * URL は本番のアドレス（baseUrl）で書く。guid は議案のページの URL（同じ議案を二度届けない）。
 */
export function buildRssFeed(feed: RssFeed): string {
  const base = feed.baseUrl.replace(/\/+$/, "");
  const items = feed.items
    .map((item) => {
      const url = escapeXml(`${base}${item.path}`);
      const lines = [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <description>${escapeXml(item.description)}</description>`,
      ];
      if (item.date) {
        const d = new Date(item.date);
        if (!Number.isNaN(d.getTime())) {
          lines.push(`      <pubDate>${d.toUTCString()}</pubDate>`);
        }
      }
      lines.push("    </item>");
      return lines.join("\n");
    })
    .join("\n");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(feed.title)}</title>`,
    `    <link>${escapeXml(`${base}/`)}</link>`,
    `    <description>${escapeXml(feed.description)}</description>`,
    "    <language>ja</language>",
    `    <lastBuildDate>${feed.now.toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(`${base}${feed.feedPath}`)}" rel="self" type="application/rss+xml"/>`,
    ...(items ? [items] : []),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
