import { describe, expect, it } from "vitest";
import { billPageTexts } from "./bill-page-texts";

const bill = {
  name: "横浜市一般職職員の給与に関する条例等の一部改正",
  bill_number: "市第46号議案",
  bill_content: {
    title: "市の職員の給料を上げる",
    summary: "市の職員の給料を上げる議案です。",
  },
};

describe("billPageTexts", () => {
  it("やさしい題を使い、ページの題には番号を付ける", () => {
    const texts = billPageTexts(bill);
    expect(texts.shareTitle).toBe("市の職員の給料を上げる");
    expect(texts.pageTitle).toBe("市の職員の給料を上げる（市第46号議案）");
  });

  it("検索の説明は要約から始め、正式名を後ろに足す", () => {
    const texts = billPageTexts(bill);
    expect(texts.shareDescription).toBe("市の職員の給料を上げる議案です。");
    expect(texts.pageDescription).toBe(
      "市の職員の給料を上げる議案です。正式な名前は「横浜市一般職職員の給与に関する条例等の一部改正」（市第46号議案）です。"
    );
  });

  it("定例会の名前が分かれば、説明に入れる", () => {
    const texts = billPageTexts(bill, "令和8年第4回定例会");
    expect(texts.pageDescription).toContain(
      "（令和8年第4回定例会・市第46号議案）です。"
    );
  });

  it("要約が無い議案は正式名を使い、番号が無ければ付けない", () => {
    const texts = billPageTexts({
      name: "意見書",
      bill_number: null,
      bill_content: null,
    });
    expect(texts.pageTitle).toBe("意見書");
    expect(texts.shareDescription).toBe("正式な名前は「意見書」です。");
  });

  it("題と要約が空の文字でも、正式名を使う", () => {
    const texts = billPageTexts({
      ...bill,
      bill_content: { title: "", summary: "" },
    });
    expect(texts.shareTitle).toBe(bill.name);
    expect(texts.shareDescription).toContain(bill.name);
  });
});
