import { describe, expect, it } from "vitest";
import { applySourceCorrections } from "./source-corrections";
import type { ScrapedBill, ScrapedSession } from "./types";

const bill = (billNumber: string, submittedOn: string | null): ScrapedBill => ({
  key: billNumber,
  billNumber,
  name: "テスト",
  kind: "bill",
  submitter: "市長提出議案",
  submittedOn,
  billType: null,
  category: "",
  pdfUrl: null,
  result: null,
  resultDocUrl: null,
  amendments: [],
});

const session = (slug: string, bills: ScrapedBill[]): ScrapedSession => ({
  slug,
  name: "テスト",
  year: 2025,
  sourceUrl: "https://www.city.yokohama.lg.jp/",
  bills,
});

const dates = (s: ScrapedSession) => s.bills.map((b) => b.submittedOn);

describe("applySourceCorrections", () => {
  it("見出しの日付が誤っている議案だけを直す", () => {
    const result = applySourceCorrections(
      session("r07-2", [
        bill("市第1号議案", "2025-05-15"),
        bill("諮問市第1号", "2025-05-15"),
        bill("市第2号議案", "2025-05-15"),
        bill("市第12号議案", "2025-05-15"),
        bill("議第1号議案", "2025-05-15"),
      ])
    );
    expect(dates(result)).toEqual([
      "2025-05-15",
      "2025-05-23",
      "2025-05-23",
      "2025-05-23",
      "2025-05-15",
    ]);
  });

  it("市のページの日付が変わっていれば、そのまま使う", () => {
    const result = applySourceCorrections(
      session("r07-2", [bill("市第2号議案", "2025-05-24")])
    );
    expect(dates(result)).toEqual(["2025-05-24"]);
  });

  it("ほかの会期の同じ番号の議案は変えない", () => {
    const input = session("r08-2", [bill("市第2号議案", "2025-05-15")]);
    expect(applySourceCorrections(input)).toBe(input);
  });
});
