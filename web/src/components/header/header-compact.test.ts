import { describe, expect, it } from "vitest";
import { type CompactState, nextCompact } from "./header-compact";

const run = (
  ys: number[],
  start: CompactState = { compact: false, anchorY: 0 }
) => ys.reduce(nextCompact, start).compact;

describe("nextCompact", () => {
  it("下へ読み進めたら細くする", () => {
    expect(run([100, 200, 260])).toBe(true);
  });

  it("上のほうでは細くしない", () => {
    expect(run([40, 80, 120, 160])).toBe(false);
  });

  it("少しずつでも、同じ向きに続ければ変わる", () => {
    expect(
      run([300, 295, 290, 280, 270, 260], { compact: true, anchorY: 300 })
    ).toBe(false);
  });

  it("少し戻しただけでは変えない", () => {
    expect(run([300, 600, 580, 600, 575, 610])).toBe(true);
  });

  it("上へ戻したら元に戻し、また下へ動いたら細くする", () => {
    expect(run([800, 760])).toBe(false);
    expect(run([800, 760, 800])).toBe(true);
  });

  it("いちばん上まで一気に戻ったら元に戻す", () => {
    expect(run([800, 0])).toBe(false);
  });
});
