import { describe, expect, it } from "vitest";
import { stripBars, stripLabelXs } from "./year-strip";

describe("stripBars", () => {
  it("議案のある年だけ棒を描き、5 件より多い年は同じ高さにする", () => {
    expect(stripBars([0, 0], 100, 12)).toBe("");
    expect(stripBars([5, 0, 9], 50, 12)).toBe(
      "M11 12v-10h28v10zM111 12v-10h28v10z"
    );
  });
});

describe("stripLabelXs", () => {
  it("年ごとに 2 字の位置を返す", () => {
    expect(stripLabelXs(2, 36)).toBe("11 18 47 54");
  });
});
