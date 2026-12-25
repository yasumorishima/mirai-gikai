import { describe, expect, it } from "vitest";
import { outlinePath, outlineViewBox } from "./ward-shape";

const ring = [
  [0, -10],
  [20, 0],
  [0, 30],
];

describe("区の形", () => {
  it("輪ごとに閉じた線にする", () => {
    expect(outlinePath([ring, ring])).toBe(
      "M0 -10L20 0L0 30ZM0 -10L20 0L0 30Z"
    );
  });

  it("全部の区が、余白つきで入る", () => {
    expect(
      outlineViewBox(
        [
          { ward: "甲", rings: [ring] },
          { ward: "乙", rings: [[[50, 5]]] },
        ],
        5
      )
    ).toBe("-5 -15 60 50");
  });
});
