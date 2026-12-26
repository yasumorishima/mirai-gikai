import { describe, expect, it } from "vitest";
import {
  buildMesh,
  firstDistance,
  isPlaceModel,
  seenFrom,
  topOf,
  toRgb,
  toScreen,
  viewMatrix,
  zoomed,
} from "./place-scene";

/** 10m 四方の平らな屋根（高さ 5m）と、南の壁 */
const shape = {
  v: [0, 0, 50, 100, 0, 50, 100, 100, 50, 0, 100, 50, 0, 0, 0, 100, 0, 0],
  f: [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0],
};

describe("buildMesh", () => {
  it("m に直し、面の向きを付ける", () => {
    const { points, normals } = buildMesh(shape);
    expect(points).toHaveLength(36);
    expect([...points.slice(3, 6)]).toEqual([10, 0, 5]);
    expect([...normals.slice(0, 3)]).toEqual([0, 0, 1]);
    expect([...normals.slice(18, 21)]).toEqual([0, -1, 0]);
  });

  it("平らな面の中の斜めの線は引かず、角には引く", () => {
    // 屋根の 4 辺と、壁の残り 3 辺
    expect(buildMesh(shape).lines).toHaveLength(7 * 6);
  });
});

describe("isPlaceModel", () => {
  it("形のデータだけを受け付ける", () => {
    expect(isPlaceModel({ around: shape, place: shape })).toBe(true);
    expect(isPlaceModel({ around: shape, place: { v: [], f: [] } })).toBe(
      false
    );
    expect(isPlaceModel({ around: shape })).toBe(false);
    expect(isPlaceModel(null)).toBe(false);
  });
});

describe("topOf / firstDistance / zoomed", () => {
  it("いちばん高い所と、離れ方", () => {
    expect(topOf(shape)).toEqual([0, 0, 5]);
    expect(firstDistance([0, 0, 100])).toBeGreaterThan(
      firstDistance([0, 0, 10])
    );
    expect(zoomed(300, 0.01)).toBe(130);
    expect(zoomed(300, 100)).toBe(620);
  });
});

describe("viewMatrix / toScreen", () => {
  const top = [0, 0, 0] as const;
  it("見ている所が画面のまん中に来る", () => {
    const at = toScreen(viewMatrix({ yaw: 40, distance: 300 }, top, 1), top);
    expect(at.x).toBeCloseTo(0.5);
    expect(at.y).toBeCloseTo(0.5);
  });

  it("南から見ると、東が右、北が上（奥）", () => {
    const matrix = viewMatrix({ yaw: 0, distance: 300 }, top, 1);
    expect(toScreen(matrix, [50, 0, 0]).x).toBeGreaterThan(0.5);
    expect(toScreen(matrix, [0, 50, 0]).y).toBeLessThan(0.5);
  });

  it("東から見ると、北が右", () => {
    const matrix = viewMatrix({ yaw: 90, distance: 300 }, top, 1);
    expect(toScreen(matrix, [0, 50, 0]).x).toBeGreaterThan(0.5);
  });
});

describe("lookHeight", () => {
  it("高い塔に、どの向きからいちばん近づいても、先が枠に入る", () => {
    const tower = [10, 5, 103] as const;
    for (let yaw = 0; yaw < 360; yaw += 30) {
      const matrix = viewMatrix({ yaw, distance: zoomed(1, 1) }, tower, 1);
      expect(toScreen(matrix, tower).y).toBeGreaterThan(0.12);
    }
  });
});

describe("seenFrom", () => {
  it("向きを 8 つの方角で言う", () => {
    expect([0, 34, 90, 180, 270, -45, 360].map(seenFrom)).toEqual([
      "南",
      "南東",
      "東",
      "北",
      "西",
      "南西",
      "南",
    ]);
  });
});

describe("toRgb", () => {
  it("色の値を 0〜1 にし、読めなければ灰色", () => {
    expect(toRgb(" #ff0033")).toEqual([1, 0, 0.2]);
    expect(toRgb("#f03")).toEqual([1, 0, 0.2]);
    expect(toRgb("")).toEqual([0.5, 0.5, 0.5]);
  });
});
