import { describe, expect, it } from "vitest";
import { siteConfig } from "@/config/site.config";
import { pageMetadata } from "./page-metadata";

describe("pageMetadata", () => {
  const metadata = pageMetadata({
    title: "定例会の日程",
    description: "本会議の日付です。",
    path: "/schedule",
  });

  it("題にはサイト名を付け、共有のときの題はページの名前だけにする", () => {
    expect(metadata.title).toBe(`定例会の日程 | ${siteConfig.siteName}`);
    expect(metadata.openGraph?.title).toBe("定例会の日程");
    expect(metadata.twitter?.title).toBe("定例会の日程");
  });

  it("正しいアドレスを入れ、RSS の案内も残す", () => {
    expect(metadata.alternates?.canonical).toBe("/schedule");
    expect(metadata.alternates?.types).toHaveProperty("application/rss+xml");
  });
});
