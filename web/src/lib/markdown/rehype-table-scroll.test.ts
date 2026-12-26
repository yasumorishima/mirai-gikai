import type { Element, Root } from "hast";
import { describe, expect, it } from "vitest";
import {
  cellText,
  isShort,
  rehypeTableScroll,
  splitNumbers,
} from "./rehype-table-scroll";

function cell(tagName: "th" | "td", value: string): Element {
  return {
    type: "element",
    tagName,
    properties: {},
    children: [{ type: "text", value }],
  };
}

function table(rows: string[][]): Element {
  const [head, ...body] = rows;
  const row = (values: string[], tag: "th" | "td"): Element => ({
    type: "element",
    tagName: "tr",
    properties: {},
    children: values.map((value) => cell(tag, value)),
  });
  return {
    type: "element",
    tagName: "table",
    properties: {},
    children: [
      {
        type: "element",
        tagName: "thead",
        properties: {},
        children: [row(head, "th")],
      },
      {
        type: "element",
        tagName: "tbody",
        properties: {},
        children: body.map((values) => row(values, "td")),
      },
    ],
  };
}

function classesOf(root: Root): string[][] {
  const out: string[][] = [];
  const visit = (node: Element | Root) => {
    for (const child of node.children) {
      if (child.type !== "element") continue;
      if (child.tagName === "th" || child.tagName === "td") {
        out.push((child.properties.className as string[]) ?? []);
      }
      visit(child);
    }
  };
  visit(root);
  return out;
}

describe("isShort", () => {
  it.each(["0", "第1条", "不納欠損額", " 可決 "])("%s は折らない", (text) => {
    expect(isShort(text)).toBe(true);
  });

  it.each(["", " ", "資産活用推進基金収入"])("「%s」は当たらない", (text) => {
    expect(isShort(text)).toBe(false);
  });
});

describe("splitNumbers", () => {
  const numbers = (text: string) =>
    splitNumbers(text)
      .filter((part) => part.isNumber)
      .map((part) => part.value);

  it.each([
    "△1,228,592,318",
    "約1億2,000万円",
    "1兆7,649億9,755万5,000円",
    "30,243.29平方メートル",
    "令和11年3月31日",
    "令和元年度",
    "20番地の1",
    "22番10号",
    "第72条の3",
    "836番の1",
    "令和７年７月31日",
    "９番28号",
  ])("%s は 1 つのかたまり", (text) => {
    expect(numbers(text)).toEqual([text]);
  });

  it("文の中の数をすべて取り出し、つなぐと元の文に戻る", () => {
    const text = "12,496,000,000円／令和8年12月25日（約125億円）まで";
    expect(numbers(text)).toEqual([
      "12,496,000,000円",
      "令和8年12月25日",
      "約125億円",
    ]);
    expect(
      splitNumbers(text)
        .map((part) => part.value)
        .join("")
    ).toBe(text);
  });

  it("短い数は包まない", () => {
    expect(numbers("3つの区の10件")).toEqual([]);
  });
});

describe("cellText", () => {
  it("読み上げ用の見えない文は含めない", () => {
    const link = cell("td", "調定額");
    link.children.push({
      type: "element",
      tagName: "span",
      properties: { className: ["sr-only"] },
      children: [{ type: "text", value: "（ことばの説明へ）" }],
    });
    expect(cellText(link)).toBe("調定額");
  });
});

describe("rehypeTableScroll", () => {
  it("入れ子の中の表も TableScroll で包む", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "section",
          properties: {},
          children: [table([["a", "b"]])],
        },
      ],
    };
    rehypeTableScroll()(tree);
    const section = tree.children[0] as Element;
    const wrapper = section.children[0] as Element;
    expect(wrapper.tagName).toBe("TableScroll");
    expect((wrapper.children[0] as Element).tagName).toBe("table");
  });

  it("3 列までの表は、短い語と数だけ折らないようにする", () => {
    const tree: Root = {
      type: "root",
      children: [
        table([
          ["項目", "かかる見込みの金額"],
          ["本牧ふ頭の工事", "1,000,000円"],
        ]),
      ],
    };
    rehypeTableScroll()(tree);
    expect(classesOf(tree)).toEqual([
      ["whitespace-nowrap", "print:whitespace-normal"],
      [],
      [],
      [],
    ]);
    expect((tree.children[0] as Element).properties.wide).toBe(false);
  });

  it("4 列からの表は、幅を取り、左の列を止める", () => {
    const tree: Root = {
      type: "root",
      children: [
        table([
          ["款", "予算現額と決算額", "決算", "説明"],
          ["収入", "1,000円", "900円", "市民税や固定資産税など"],
        ]),
      ],
    };
    rehypeTableScroll()(tree);
    const classes = classesOf(tree);
    expect((tree.children[0] as Element).properties.wide).toBe(true);
    expect(classes[0]).toContain("table-sticky-cell");
    expect(classes[1]).toEqual(["min-w-[7em]", "print:min-w-0"]);
    expect(classes[4]).toContain("table-sticky-cell");
    expect(classes[7]).toEqual(["min-w-[8.5em]", "print:min-w-0"]);
  });
});

describe("空の見出し", () => {
  const heads = (rows: string[][]) => {
    const root: Root = { type: "root", children: [table(rows)] };
    rehypeTableScroll()(root);
    return cellText({
      type: "element",
      tagName: "div",
      properties: {},
      children: root.children as Element[],
    });
  };
  it("番号の列は「番号」、ほかは「項目」。書いてある見出しは変えない", () => {
    expect(
      heads([
        ["", "会社"],
        ["1（代表者）", "A"],
        ["2", "B"],
      ])
    ).toBe("番号会社1（代表者）A2B");
    expect(
      heads([
        ["", "金額"],
        ["変える前", "5円"],
      ])
    ).toBe("項目金額変える前5円");
    expect(
      heads([
        ["名前", "金額"],
        ["", "5円"],
      ])
    ).toBe("名前金額5円");
  });
});
