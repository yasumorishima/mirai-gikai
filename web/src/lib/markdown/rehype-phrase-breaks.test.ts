import type { Element, Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypePhraseBreaks } from "./rehype-phrase-breaks";

function run(tree: Root): Root {
  rehypePhraseBreaks()(tree);
  return tree;
}

function p(...children: Element["children"]): Element {
  return { type: "element", tagName: "p", properties: {}, children };
}

function textOf(node: Root | Element): string {
  return node.children
    .map((c) =>
      c.type === "text" ? c.value : c.type === "element" ? textOf(c) : ""
    )
    .join("");
}

describe("rehypePhraseBreaks", () => {
  it("文の文節の切れ目に wbr を入れ、文字は変えない", () => {
    const text = "この議案は市の予算を変えるものです。";
    const tree = run({
      type: "root",
      children: [p({ type: "text", value: text })],
    });
    const para = tree.children[0] as Element;
    const wbrs = para.children.filter(
      (c) => c.type === "element" && c.tagName === "wbr"
    );
    expect(wbrs.length).toBeGreaterThan(0);
    expect(textOf(para)).toBe(text);
  });

  it("入れ子の要素（太字など）の中の文も分ける", () => {
    const text = "この議案は市の予算を変えるものです。";
    const strong: Element = {
      type: "element",
      tagName: "strong",
      properties: {},
      children: [{ type: "text", value: text }],
    };
    run({ type: "root", children: [p(strong)] });
    expect(
      strong.children.some((c) => c.type === "element" && c.tagName === "wbr")
    ).toBe(true);
  });

  it("code の中は分けない", () => {
    const code: Element = {
      type: "element",
      tagName: "code",
      properties: {},
      children: [
        { type: "text", value: "この議案は市の予算を変えるものです。" },
      ],
    };
    run({ type: "root", children: [p(code)] });
    expect(code.children).toHaveLength(1);
  });

  it("1 つの文節だけの文はそのまま", () => {
    const tree = run({
      type: "root",
      children: [p({ type: "text", value: "議案" })],
    });
    expect((tree.children[0] as Element).children).toHaveLength(1);
  });

  it("pre と iframe の中は分けない", () => {
    const text = "この議案は市の予算を変えるものです。";
    for (const tagName of ["pre", "iframe"]) {
      const el: Element = {
        type: "element",
        tagName,
        properties: {},
        children: [{ type: "text", value: text }],
      };
      run({ type: "root", children: [el] });
      expect(el.children).toHaveLength(1);
    }
  });

  it("表の行の間の空白には wbr を入れない（表の組み立てを壊さない）", () => {
    const tr: Element = {
      type: "element",
      tagName: "tr",
      properties: {},
      children: [{ type: "text", value: "\n  \n" }],
    };
    const tbody: Element = {
      type: "element",
      tagName: "tbody",
      properties: {},
      children: [
        { type: "text", value: "\n" },
        tr,
        { type: "text", value: " " },
      ],
    };
    run({ type: "root", children: [tbody] });
    const hasWbr = (el: Element): boolean =>
      el.children.some(
        (c) => c.type === "element" && (c.tagName === "wbr" || hasWbr(c))
      );
    expect(hasWbr(tbody)).toBe(false);
  });
});
