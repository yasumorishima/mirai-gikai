import { describe, expect, it } from "vitest";
import {
  buildBillWards,
  buildBillWardsFromRepo,
  readBillWardsFile,
} from "./bill-wards";
import { type ContentFile, uuidV5 } from "./build-sync";
import type { ScrapedBill, ScrapedSession } from "./types";

const bill = (billNumber: string): ScrapedBill => ({
  key: `r08-4:${billNumber}`,
  billNumber,
  name: billNumber,
  kind: "bill",
  submitter: "市長提出議案",
  submittedOn: "2026-11-20",
  billType: "一般議案",
  category: "指定管理者の指定",
  pdfUrl: null,
  result: null,
  resultDocUrl: null,
  amendments: [],
});

const session: ScrapedSession = {
  slug: "r08-4",
  name: "令和8年第4回定例会",
  year: 2026,
  sourceUrl: "https://example.com/r08-4",
  bills: [bill("市第58号議案"), bill("市第59号議案")],
};

const file = (
  billNumber: string,
  level: "normal" | "hard",
  wards: string[] = []
): ContentFile => ({
  slug: "r08-4",
  billNumber,
  level,
  title: "題",
  summary: "要約",
  content: "本文",
  tags: [],
  starts: [],
  wards,
});

describe("buildBillWards", () => {
  it("normal の wards を議案の id ごとにまとめ、区の無い議案は入れない", () => {
    expect(
      buildBillWards(
        [session],
        [
          file("市第58号議案", "normal", ["西区", "中区"]),
          file("市第58号議案", "hard"),
          file("市第59号議案", "normal"),
          file("市第59号議案", "hard"),
        ]
      )
    ).toEqual({ [uuidV5("bill:r08-4:市第58号議案")]: ["西区", "中区"] });
  });
});

describe("data/yokohama/bill-wards.json", () => {
  it("要約の wards: と同じ（要約を直したら build-bill-wards で作り直す）", async () => {
    expect(await readBillWardsFile()).toBe(await buildBillWardsFromRepo());
  });
});
