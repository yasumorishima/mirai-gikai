import { describe, expect, it } from "vitest";
import { firstItemCount } from "./first-items";

describe("firstItemCount", () => {
  it("長い一覧は初めの 20 件", () => {
    expect(firstItemCount(70, false)).toBe(20);
    expect(firstItemCount(26, false)).toBe(20);
  });

  it("残りが 5 件までなら全部見せる", () => {
    expect(firstItemCount(25, false)).toBe(25);
    expect(firstItemCount(3, false)).toBe(3);
  });

  it("続きを開いたら全部", () => {
    expect(firstItemCount(70, true)).toBe(70);
  });
});
