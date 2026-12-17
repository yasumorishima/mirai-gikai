import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import { rehypeDropLeadingH1 } from "./rehype-drop-leading-h1";

const processor = unified()
  .use(remarkParse)
  .use(remarkRehype)
  .use(rehypeDropLeadingH1)
  .use(rehypeStringify);

async function render(markdown: string): Promise<string> {
  return (await processor.process(markdown)).toString().replace(/\n/g, "");
}

describe("rehypeDropLeadingH1", () => {
  it("本文の先頭の h1（題名と同じ見出し）を外す", async () => {
    expect(await render("# 題名\n\n## 何の報告か\n\n本文です。")).toBe(
      "<h2>何の報告か</h2><p>本文です。</p>"
    );
  });

  it("先頭でない h1 は外さず h2 に下げる", async () => {
    expect(await render("前書き\n\n# 大見出し\n\n本文")).toBe(
      "<p>前書き</p><h2>大見出し</h2><p>本文</p>"
    );
  });

  it("先頭の h1 を外したあとに残る h1 も h2 に下げる", async () => {
    expect(await render("# 題名\n\n# もう一つ")).toBe("<h2>もう一つ</h2>");
  });

  it("h1 が無ければ何も変えない", async () => {
    expect(await render("## 見出し\n\n本文")).toBe(
      "<h2>見出し</h2><p>本文</p>"
    );
  });

  it("空の本文でも落ちない", async () => {
    expect(await render("")).toBe("");
  });
});
