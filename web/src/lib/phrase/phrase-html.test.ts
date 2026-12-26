import { describe, expect, it } from "vitest";
import { phraseHtml } from "./phrase-html";

describe("phraseHtml", () => {
  it("文節の切れ目に <wbr> を入れる", () => {
    const html = phraseHtml("市の職員の給料を引き上げる条例");
    expect(html).toContain("<wbr>");
    expect(html.replaceAll("<wbr>", "")).toBe("市の職員の給料を引き上げる条例");
  });

  it("文の中の記号は、タグや属性として読まれない形にする", () => {
    const html = phraseHtml(`<img src=x onerror="a('b')"> & 市`);
    expect(html.replaceAll("<wbr>", "")).toBe(
      "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt; &amp; 市"
    );
  });

  it("空の文は空のまま", () => {
    expect(phraseHtml("")).toBe("");
  });
});
