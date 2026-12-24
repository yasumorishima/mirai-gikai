import { describe, expect, it } from "vitest";
import { activeSectionId } from "./active-section";

const tops = [
  { id: "a", top: -200 },
  { id: "b", top: 90 },
  { id: "c", top: 500 },
];

describe("activeSectionId", () => {
  it("線の上に来ている、いちばん下の見出しを選ぶ", () => {
    expect(activeSectionId(tops, 120, false)).toBe("b");
  });

  it("ちょうど線の上も数える", () => {
    expect(activeSectionId(tops, 90, false)).toBe("b");
  });

  it("まだどの見出しも来ていなければ null", () => {
    expect(activeSectionId([{ id: "a", top: 400 }], 120, false)).toBeNull();
  });

  it("ページの終わりでは、最後の見出し", () => {
    expect(activeSectionId(tops, 120, true)).toBe("c");
  });

  it("見出しが無ければ null", () => {
    expect(activeSectionId([], 120, true)).toBeNull();
  });
});
