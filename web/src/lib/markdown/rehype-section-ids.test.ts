import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypeSectionIds } from "./rehype-section-ids";

const h = (tagName: string) => ({
  type: "element" as const,
  tagName,
  properties: {},
  children: [],
});

describe("rehypeSectionIds", () => {
  it("h2 だけに、出てきた順の id を付ける", () => {
    const tree: Root = {
      type: "root",
      children: [h("h2"), h("section"), h("h3"), h("h2")],
    };
    rehypeSectionIds()(tree);
    expect(
      tree.children.map((c) => c.type === "element" && c.properties.id)
    ).toEqual(["section-1", undefined, undefined, "section-2"]);
  });
});
