import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { feedPath } from "@/lib/routes";

export const OG_IMAGE = {
  url: "/ogp.jpg",
  width: 1200,
  height: 630,
  alt: `${siteConfig.siteName}のOGPイメージ`,
};

/** RSS リーダーがページから見つけられるように */
export const FEED_ALTERNATES = {
  "application/rss+xml": [
    {
      url: feedPath(),
      title: `${siteConfig.siteName}（新しく要約を載せた議案）`,
    },
  ],
};

/**
 * ページの題・説明・正しいアドレス。
 * openGraph と twitter は layout のものに上書きされず丸ごと引き継がれるので、
 * ページごとに書かないと、どのページを共有してもサイト名だけが出てしまう。
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title: `${title} | ${siteConfig.siteName}`,
    description,
    alternates: { canonical: path, types: FEED_ALTERNATES },
    openGraph: {
      title,
      description,
      url: path,
      siteName: siteConfig.siteName,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE.url],
    },
  };
}
