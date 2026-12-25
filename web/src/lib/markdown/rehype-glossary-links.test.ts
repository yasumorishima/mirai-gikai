import type { Element, Root } from "hast";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import {
  addExtraWords,
  glossaryTermOf,
  linkGlossaryTerms,
} from "./rehype-glossary-links";
import { rehypeWrapSections } from "./rehype-wrap-sections";

async function render(markdown: string): Promise<string> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(rehypeWrapSections);
  const tree = (await processor.run(processor.parse(markdown))) as Root;
  linkGlossaryTerms(tree);
  return unified().use(rehypeStringify).stringify(tree);
}

const SAMPLE = `## 何の報告か
市長が専決処分をしました。専決処分は議会が任せたものです。補正予算の話もあります。

## ことばの説明
- **専決処分**：市長が代わりに決めること。
- **補正予算（ほせいよさん）**：年の途中で予算を変えること。
- **予算**：1年のお金の使い道。
`;

describe("glossaryTermOf", () => {
  it("末尾の読みのかっこを外す", () => {
    expect(glossaryTermOf("補正予算（ほせいよさん）")).toBe("補正予算");
    expect(glossaryTermOf("債務負担行為 (さいむふたんこうい)")).toBe(
      "債務負担行為"
    );
  });

  it("言い換えのかっこと末尾の「：」を外す", () => {
    expect(glossaryTermOf("共同企業体（JV）")).toBe("共同企業体");
    expect(glossaryTermOf("専決処分：")).toBe("専決処分");
  });

  it("かっこが無ければそのまま", () => {
    expect(glossaryTermOf("専決処分")).toBe("専決処分");
  });
});

describe("linkGlossaryTerms", () => {
  it("本文で最初に出てくる語だけを説明へのリンクにする", async () => {
    const html = await render(SAMPLE);
    expect(html).toContain(
      '<a href="#term-1" id="term-ref-1" class="glossary-term-link">専決処分<span class="sr-only" data-read-aloud-skip="">（ことばの説明へ）</span></a>'
    );
    expect(html).toContain("をしました。専決処分は");
    expect(html.match(/href="#term-1"/g)).toHaveLength(1);
  });

  it("長い語を先に当て、短い語が長い語の一部にリンクされない", async () => {
    const html = await render(SAMPLE);
    expect(html).toContain('class="glossary-term-link">補正予算<span');
    // 「予算」は単独では本文に出ないのでリンクしない
    expect(html).not.toContain('href="#term-3"');
  });

  it("説明の項目に id を付け、リンクされた語だけに本文へ戻るリンクを付ける", async () => {
    const html = await render(SAMPLE);
    expect(html).toContain('<li id="term-1">');
    expect(html).toContain('<li id="term-3">');
    expect(html).toContain(
      '<a href="#term-ref-1" class="glossary-back-link" data-read-aloud-skip="">本文へ戻る<span class="sr-only" data-read-aloud-skip="">（専決処分）</span></a>'
    );
    expect(html).not.toContain('href="#term-ref-3"');
  });

  it("見出しとコードと既存のリンクの中は変えない", async () => {
    const html = await render(`## 専決処分とは
\`専決処分\` と [専決処分](https://example.com) について。

## ことばの説明
- **専決処分**：市長が代わりに決めること。
`);
    expect(html).toContain("<h2>専決処分とは</h2>");
    expect(html).toContain("<code>専決処分</code>");
    expect(html).not.toContain('href="#term-1"');
  });

  it("ことばの説明の見出しが無ければ何も変えない", async () => {
    const markdown = "## 内容\n専決処分の話。\n";
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: "専決処分の話。" }],
        } as Element,
      ],
    };
    const before = JSON.stringify(tree);
    linkGlossaryTerms(tree);
    expect(JSON.stringify(tree)).toBe(before);
    expect(await render(markdown)).not.toContain("glossary");
  });

  it("太字で始まらない行（出典の一文など）は項目にしない", async () => {
    const html = await render(`## 内容
専決処分の話。

## ことばの説明
- 議案のPDFを読んで書いています。
- **専決処分**：市長が代わりに決めること。
`);
    expect(html).toContain('<li id="term-1"><strong>専決処分</strong>');
    expect(html).toContain("<li>議案のPDFを読んで書いています。</li>");
  });

  it("太字の無い「語：説明」の項目も語として扱う", async () => {
    const html = await render(`## 内容
指定管理者が施設を管理します。結果は次のとおりです。

## ことばの説明
- 指定管理者：市の代わりに施設を管理する団体。
- 議案のPDF（全4ページ）を読んで書いています。
`);
    expect(html).toContain(
      '<a href="#term-1" id="term-ref-1" class="glossary-term-link">指定管理者<span'
    );
    expect(html).toContain('<li id="term-1">指定管理者：');
    expect(html).not.toContain('href="#term-2"');
  });

  it("太字の無い見出し語は、かっこを外してから長さを見る", async () => {
    const html = await render(`## 内容
PFIで建てます。

## ことばの説明
- PFI（Private Finance Initiative）：民間のお金と知恵で施設を建てるやり方。
`);
    expect(html).toContain('<li id="term-1">');
    expect(html).toContain('class="glossary-term-link">PFI<span');
  });

  it("まとめた見出し語（諮問・答申）は分けずに、そのままの形でだけ探す", async () => {
    const html = await render(`## 内容
町区域の変更をします。

## ことばの説明
- **町区域の設定・変更・廃止**：町の名前と範囲を決めること。
`);
    expect(html).toContain('<li id="term-1">');
    expect(html).not.toContain("glossary-term-link");
  });

  it("元の文の文節の切れ目にあたるリンクの前後には、折り返せるよう wbr を入れる", async () => {
    const html = await render(`## 内容
市営住宅等の使用料を滞納している人がいます。

## ことばの説明
- **滞納**：期限までにお金を納めていないこと。
`);
    expect(html).toContain("使用料を<wbr><a");
    // 「滞納｜している」は一つの文節なので、後ろには入れない
    expect(html).toContain("</a>している");
  });
});

describe("addExtraWords", () => {
  const words = [
    { word: "付託", kana: "ふたく", text: "預けることです。" },
    { word: "補正予算", text: "変えることです。" },
    { word: "損害賠償", text: "うめ合わせです。" },
  ];
  const el = (tagName: string, ...children: unknown[]) => ({
    type: "element",
    tagName,
    properties: {},
    children: children.map((c) =>
      typeof c === "string" ? { type: "text", value: c } : c
    ),
  });
  const added = (body: string, ...explained: string[]) => {
    const list = el(
      "ul",
      ...explained.map((t) => el("li", el("strong", t), "：説明"))
    );
    const tree = {
      type: "root",
      children: [
        el("section", el("p", body)),
        el("h2", "ことばの説明"),
        el("section", list),
      ],
    };
    addExtraWords(tree as never, words);
    return (
      list.children as { children: { children: { value: string }[] }[] }[]
    )
      .slice(explained.length)
      .map((li) => li.children[0].children[0].value);
  };

  it("本文にあって説明の無い言葉を、読みを付けて足す", () => {
    expect(added("委員会に付託されました。", "市債")).toEqual([
      "付託（ふたく）",
    ]);
  });

  it("もう説明がある言葉・その長い語の一部・漢字が続く語には足さない", () => {
    expect(added("付託した。", "付託・議決")).toEqual([]);
    expect(added("一般会計補正予算です。", "一般会計補正予算")).toEqual([]);
    expect(added("損害賠償額を決めた。", "市債")).toEqual([]);
  });
});
