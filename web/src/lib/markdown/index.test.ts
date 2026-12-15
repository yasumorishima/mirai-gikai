import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseMarkdown } from "./index";

describe("parseMarkdown", () => {
  it("should not allow malicious iframe elements", async () => {
    const markdown = `<iframe src="https://malicious.com/evil" onload="alert('XSS')"></iframe>

https://www.youtube.com/watch?v=safe123`;

    const result = await parseMarkdown(markdown);
    const html = renderToStaticMarkup(result);

    // 悪意のあるiframeは削除され、YouTube埋め込みだけが残ることを確認
    expect(html).not.toContain("malicious.com");
    expect(html).not.toContain("onload");
    expect(html).toContain('src="https://www.youtube.com/embed/safe123"');
  });
});

describe("parseMarkdown の文節の切れ目", () => {
  it("本文に <wbr> が入り、文字は変わらない", async () => {
    const text = "この議案は市の予算を変えるものです。";
    const html = renderToStaticMarkup(await parseMarkdown(text));
    expect(html).toContain("<wbr/>");
    expect(html.replaceAll("<wbr/>", "")).toContain(text);
  });
});
