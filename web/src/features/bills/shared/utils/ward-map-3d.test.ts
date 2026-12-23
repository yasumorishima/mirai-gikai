import { describe, expect, it } from "vitest";
import wards from "../../../../../../data/yokohama/wards.json";
import wardShapes from "../data/ward-shapes.json";
import {
  buildWardMap3d,
  easeOut,
  nextTurn,
  placeWardLabels,
  topWard,
  type WardShape,
  wardLabelSize,
  wardLevel,
} from "./ward-map-3d";

const SHAPES = wardShapes as WardShape[];

// 北（奥）と南（手前）にならぶ 2 つの四角
const north: WardShape = {
  ward: "北区",
  rings: [
    [
      [-100, -100],
      [100, -100],
      [100, 0],
      [-100, 0],
    ],
  ],
};
const south: WardShape = {
  ward: "南区",
  rings: [
    [
      [-100, 0],
      [100, 0],
      [100, 100],
      [-100, 100],
    ],
  ],
};
const counts = new Map([
  ["北区", 10],
  ["南区", 20],
]);
const order = (degrees: number) =>
  buildWardMap3d([south, north], counts, degrees).blocks.map((b) => b.ward);

describe("ward-shapes.json", () => {
  it("横浜市の 18 区が、市の並びの順で全部ある", () => {
    expect(SHAPES.map((s) => s.ward)).toEqual(wards);
  });
});

describe("buildWardMap3d", () => {
  it("奥の区から描く。半分回すと逆になる", () => {
    expect(order(0)).toEqual(["北区", "南区"]);
    expect(order(180)).toEqual(["南区", "北区"]);
  });

  it.each([
    0, 45, 100, 180, 315,
  ])("%i 度でも 18 区が 1 回ずつ出る", (degrees) => {
    const { blocks } = buildWardMap3d(SHAPES, counts, degrees);
    expect(blocks.map((b) => b.ward).sort()).toEqual([...wards].sort());
  });

  it("北の青葉区と南の金沢区の前後が、半分回すと入れ替わる", () => {
    const aobaFirst = (degrees: number) => {
      const names = buildWardMap3d(SHAPES, counts, degrees).blocks.map(
        (b) => b.ward
      );
      return names.indexOf("青葉区") < names.indexOf("金沢区");
    };
    expect(aobaFirst(0)).toBe(true);
    expect(aobaFirst(180)).toBe(false);
  });

  it("高さは件数に比例する", () => {
    const heightOf = (ward: string) => {
      const at = (grow: number) =>
        buildWardMap3d([north, south], counts, 0, grow).blocks.find(
          (b) => b.ward === ward
        )?.label.y ?? 0;
      return at(0) - at(1);
    };
    expect(heightOf("南区")).toBe(heightOf("北区") * 2);
  });

  it("平らなときは横の面を描かない", () => {
    const { blocks } = buildWardMap3d([north, south], counts, 0, 0);
    for (const b of blocks) expect(b.sides).toEqual({ light: "", dark: "" });
  });

  it("立ち上がる途中でも絵の枠は変わらない", () => {
    expect(buildWardMap3d(SHAPES, counts, 30, 0).viewBox).toEqual(
      buildWardMap3d(SHAPES, counts, 30, 1).viewBox
    );
  });

  it("1 件も無いときや、数の無い区があっても数字が壊れない", () => {
    const map = buildWardMap3d(SHAPES, new Map(), 0);
    expect(map.blocks).toHaveLength(18);
    expect(JSON.stringify(map)).not.toMatch(/NaN|null/);
  });
});

describe("wardLevel", () => {
  it("いちばん少ない区が 0、いちばん多い区が 4", () => {
    expect(wardLevel(31, 31, 90)).toBe(0);
    expect(wardLevel(90, 31, 90)).toBe(4);
    expect(wardLevel(5, 5, 5)).toBe(0);
  });
});

describe("placeWardLabels", () => {
  const same = new Map(SHAPES.map((s) => [s.ward, 50]));

  it("北を上にした最初の向きでは、18 区の名前が全部出る", () => {
    const { blocks, viewBox } = buildWardMap3d(SHAPES, same, 0);
    const labels = placeWardLabels(blocks, wardLabelSize(viewBox));
    expect(labels).toHaveLength(18);
    expect(labels.map((l) => l.name)).toContain("保土ケ谷");
  });

  it("重なるときは名前を省くが、選んだ区は出す", () => {
    const { blocks } = buildWardMap3d([north, south], counts, 0);
    const names = (selected?: string) =>
      placeWardLabels(blocks, 400, selected).map((l) => l.name);
    expect(names()).toEqual(["南"]);
    expect(names("北区")).toEqual(["北"]);
  });
});

describe("topWard", () => {
  it("いちばん多い区。同じ数なら先の区、全部 0 件なら無し", () => {
    expect(topWard([{ count: 1 }, { count: 3 }, { count: 3 }])).toEqual({
      count: 3,
    });
    const chips = [
      { ward: "a", count: 3 },
      { ward: "b", count: 3 },
    ];
    expect(topWard(chips)?.ward).toBe("a");
    expect(topWard([{ count: 0 }])).toBeUndefined();
  });
});

describe("easeOut", () => {
  it("0 から 1 で、外れた値は端にそろえる", () => {
    expect([easeOut(-1), easeOut(0), easeOut(1), easeOut(2)]).toEqual([
      0, 0, 1, 1,
    ]);
  });
});

describe("wardLabelSize", () => {
  const box = { width: 800, height: 850 };
  const px = (frame: number, rem: number) =>
    (wardLabelSize(box, frame, rem) * frame) / 850;

  it("狭い画面でも、画面での大きさは 13px を保つ", () => {
    expect(px(256, 16)).toBeCloseTo(13);
    expect(px(326, 16)).toBeCloseTo(13);
  });

  it("「文字を大きく」にすると大きくなり、広い画面では絵に合わせて大きくなる", () => {
    expect(px(326, 18)).toBeGreaterThan(px(326, 16));
    expect(px(544, 16)).toBeGreaterThan(18);
  });
});

describe("nextTurn", () => {
  it("押した回数だけ回り、なぞったあとは切りのよい角度に止まる", () => {
    expect(nextTurn(nextTurn(0, 45), 45)).toBe(90);
    expect(nextTurn(0, -45)).toBe(-45);
    expect(nextTurn(50, 45)).toBe(90);
  });
});
