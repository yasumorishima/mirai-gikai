import { describe, expect, it } from "vitest";
import {
  buildMesh,
  COVER_REACH,
  COVER_SIZE,
  coverOf,
  isPlaceModel,
  middlesOf,
  seenFrom,
  toRgb,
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

/** 離れた 2 枚の三角形。2 枚目は東へ 100m */
const two = {
  v: [0, 0, 0, 30, 0, 0, 0, 30, 60, 1000, 0, 0, 1030, 0, 0, 1000, 30, 60],
  f: [0, 1, 2, 3, 4, 5],
};

describe("middlesOf", () => {
  it("つながった形ごとの真ん中を返す", () => {
    const middles = middlesOf(two);
    expect(middles[0]).toEqual(middles[2]);
    expect(middles[0][0]).toBeCloseTo(1);
    expect(middles[4][0]).toBeCloseTo(101);
  });
});

describe("buildMesh（地面に置く）", () => {
  const groundAt = (x: number) => (x > 50 ? 20 : 10);
  it("棟ごとに地面の高さに置き、足元を埋める", () => {
    const { points } = buildMesh(two, { groundAt, reach: 1000 });
    expect([points[2], points[8], points[11], points[17]]).toEqual([
      4, 16, 14, 26,
    ]);
  });
  it("範囲の外の棟は除く", () => {
    expect(buildMesh(two, { groundAt, reach: 50 }).points).toHaveLength(9);
  });
  it("輪は、頂点ごとに地面に沿わせる", () => {
    const { points } = buildMesh(two, { groundAt, drape: true });
    expect([points[2], points[11]]).toEqual([10, 20]);
  });
});

describe("coverOf", () => {
  const at = (cover: Uint8Array, x: number, y: number) => {
    const cell = (m: number) =>
      Math.floor(((m + COVER_REACH) / (COVER_REACH * 2)) * COVER_SIZE);
    return cover[cell(y) * COVER_SIZE + cell(x)];
  };
  it("建物のある所だけに印を付け、範囲の外の棟は除く", () => {
    const cover = coverOf([{ shape: two, reach: 1000 }]);
    expect([at(cover, 1, 1), at(cover, 101, 1), at(cover, 50, 0)]).toEqual([
      255, 255, 0,
    ]);
    expect(at(coverOf([{ shape: two, reach: 50 }]), 101, 1)).toBe(0);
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
