import { describe, expect, it } from "vitest";
import { routes } from "@/lib/routes";
import { crawlRel } from "./crawl-rules";

describe("crawlRel", () => {
  it.each([
    routes.searchByWord("学校"),
    routes.searchByTag("t", 2025),
    routes.searchFiltered({ ward: "中区", kind: "petition" }),
    routes.searchPage({ tag: "t" }, 2),
    routes.petitionsBy({ tag: "t", year: 2025 }),
    routes.ordinancesByWord("公園"),
    routes.worksByWord("公園"),
    routes.sessionBillsByResult("r8-4", "可決"),
    routes.sessionBillsByFaction("r8-4", "公明党"),
    routes.contactAboutBill("abc"),
  ])("組み合わせや言葉の結果はたどらせない: %s", (href) => {
    expect(crawlRel(href)).toBe("nofollow");
  });

  it.each([
    routes.search(),
    routes.searchByTag("t"),
    routes.searchByWard("中区"),
    routes.searchFiltered({ year: 2025 }),
    routes.petitionsBy({ tag: "t" }),
    routes.ordinance("横浜市公園条例"),
    routes.wards("中区"),
    routes.sessionBills("r8-4"),
    routes.contact(),
    routes.billDetail("abc"),
    // 画像。&q= は画質で、言葉で探すの ?q= とは別
    "/_next/image?url=%2Fogp.jpg&w=640&q=75",
  ])("数の決まったページはたどってよい: %s", (href) => {
    expect(crawlRel(href)).toBeUndefined();
  });

  it("# から後ろは見ない", () => {
    expect(crawlRel("/faq#/contact?a=1&q=2")).toBeUndefined();
  });
});
