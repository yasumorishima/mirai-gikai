import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findBillSources } from "./bill-sources";

const CITY = "https://www.city.yokohama.lg.jp/shikai";
const session = {
  sourceUrl: `${CITY}/gianR08-4.html`,
  bills: [
    { billNumber: "市第1号議案", pdfUrl: `${CITY}/s1.pdf` },
    { billNumber: "市第11号議案", pdfUrl: null },
  ],
};

describe("findBillSources", () => {
  it("番号の合う議案の PDF と、定例会の一覧を返す", () => {
    expect(findBillSources(session, "市第1号議案")).toEqual({
      pdfUrl: `${CITY}/s1.pdf`,
      listUrl: `${CITY}/gianR08-4.html`,
    });
  });

  it("PDF が無い議案は、一覧だけ返す", () => {
    expect(findBillSources(session, "市第11号議案")?.pdfUrl).toBeNull();
  });

  it("番号が合わない・番号が無いなら null", () => {
    expect(findBillSources(session, "市第2号議案")).toBeNull();
    expect(findBillSources(session, null)).toBeNull();
  });

  it("市のサイトでないアドレスは出さない", () => {
    expect(
      findBillSources(
        { ...session, sourceUrl: "https://example.com/" },
        "市第1号議案"
      )
    ).toBeNull();
    expect(
      findBillSources(
        {
          ...session,
          bills: [
            { billNumber: "市第1号議案", pdfUrl: "https://example.com/a.pdf" },
          ],
        },
        "市第1号議案"
      )?.pdfUrl
    ).toBeNull();
  });

  it("実際のデータで、同じ定例会の中に同じ番号の議案が無く、どの議案にも資料がある", () => {
    const dir = path.resolve(
      __dirname,
      "../../../../../../data/yokohama/sessions"
    );
    for (const file of readdirSync(dir)) {
      const data = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
      const numbers = data.bills.map(
        (b: { billNumber: string }) => b.billNumber
      );
      expect(new Set(numbers).size, file).toBe(numbers.length);
      for (const number of numbers) {
        expect(
          findBillSources(data, number),
          `${file} ${number}`
        ).not.toBeNull();
      }
    }
  });
});
