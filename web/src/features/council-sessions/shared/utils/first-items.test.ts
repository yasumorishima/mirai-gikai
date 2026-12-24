import { describe, expect, it } from "vitest";
import { firstItemCount } from "./first-items";

describe("firstItemCount", () => {
  it("長い一覧は初めの 10 件", () => {
    expect(firstItemCount(70, false)).toBe(10);
    expect(firstItemCount(16, false)).toBe(10);
  });

  it("残りが 5 件までなら全部見せる", () => {
    expect(firstItemCount(15, false)).toBe(15);
    expect(firstItemCount(3, false)).toBe(3);
  });

  it("続きを開いたら全部", () => {
    expect(firstItemCount(70, true)).toBe(70);
  });
});
