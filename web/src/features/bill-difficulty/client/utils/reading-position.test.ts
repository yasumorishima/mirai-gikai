import { describe, expect, it } from "vitest";
import { pickAnchorIndex } from "./reading-position";

describe("pickAnchorIndex", () => {
  it("ヘッダーの下で最初に見えるものを選ぶ", () => {
    expect(pickAnchorIndex([-300, 40, 160, 400], 100, 800)).toBe(2);
  });

  it("画面の中に無ければ、通り過ぎた中でいちばん近いものを選ぶ", () => {
    expect(pickAnchorIndex([-900, -200, 1500], 100, 800)).toBe(1);
  });

  it("まだ下にしか無ければ選ばない", () => {
    expect(pickAnchorIndex([900, 1200], 100, 800)).toBeNull();
  });

  it("目印が無ければ選ばない", () => {
    expect(pickAnchorIndex([], 100, 800)).toBeNull();
  });
});
