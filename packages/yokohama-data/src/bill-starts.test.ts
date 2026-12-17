import { describe, expect, it } from "vitest";
import {
  buildBillStarts,
  buildBillStartsFromRepo,
  readBillStartsFile,
  stringifyBillStarts,
} from "./bill-starts";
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
  category: "条例の一部改正",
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
  starts: ContentFile["starts"] = []
): ContentFile => ({
  slug: "r08-4",
  billNumber,
  level,
  title: "題",
  summary: "要約",
  content: "本文",
  tags: [],
  starts,
  wards: [],
});

describe("buildBillStarts", () => {
  it("normal の starts を議案の id ごとにまとめ、書いていない議案は入れない", () => {
    const starts = [{ date: "2027-04-01" }];
    expect(
      buildBillStarts(
        [session],
        [
          file("市第58号議案", "normal", starts),
          file("市第58号議案", "hard"),
          file("市第59号議案", "normal"),
          file("市第59号議案", "hard"),
        ]
      )
    ).toEqual({ [uuidV5("bill:r08-4:市第58号議案")]: starts });
  });

  it("議案の無い要約は止める", () => {
    expect(() =>
      buildBillStarts(
        [session],
        [
          file("市第99号議案", "normal", [{ date: "2027-04-01" }]),
          file("市第99号議案", "hard"),
        ]
      )
    ).toThrow(/対応する議案がありません/);
  });

  it("1 つの議案を 1 行に書く（空なら {}）", () => {
    expect(stringifyBillStarts({})).toBe("{}\n");
    expect(
      stringifyBillStarts({
        b: [{ date: "2027-04-01" }],
        a: [{ date: "2027-01-01", what: "x" }],
      })
    ).toBe(
      '{\n"a":[{"date":"2027-01-01","what":"x"}],\n"b":[{"date":"2027-04-01"}]\n}\n'
    );
  });
});

describe("data/yokohama/bill-starts.json", () => {
  it("要約の starts: と同じ（要約を直したら build-bill-starts で作り直す）", async () => {
    expect(await readBillStartsFile()).toBe(await buildBillStartsFromRepo());
  });
});
