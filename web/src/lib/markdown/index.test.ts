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

describe("parseMarkdown の表", () => {
  it("列の多い表は横に送れる入れ物に入り、数は途中で分かれない", async () => {
    const html = renderToStaticMarkup(
      await parseMarkdown(
        [
          "| 項目 | 予算現額と決算額 | 期間 | 説明 |",
          "|---|--:|---|---|",
          "| 工事 | 約1億2,000万円（税込み） | 令和11年3月31日まで | 市が払うお金 |",
        ].join("\n")
      )
    );
    expect(html).toContain("overflow-x-auto");
    expect(html).toContain("table-sticky-cell");
    expect(html).toMatch(/whitespace-nowrap[^>]*>約1億2,000万円<\/span>/);
    expect(html).toMatch(/whitespace-nowrap[^>]*>令和11年3月31日<\/span>/);
  });
});
