import { describe, expect, it } from "vitest";
import wards from "../../../../../../data/yokohama/wards.json";
import wardShapes from "../data/ward-shapes.json";
import {
  blendHeights,
  buildWardMap3d,
  easeOut,
  highest,
  nextTurn,
  placeWardLabels,
  toHeights,
  topWard,
  type WardShape,
  wardAtPoint,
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
const counts = { 北区: 10, 南区: 20 };
const heights = toHeights(counts, 20);
const flat = toHeights(counts, 0);
const order = (degrees: number) =>
  buildWardMap3d([south, north], heights, degrees).blocks.map((b) => b.ward);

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
    const { blocks } = buildWardMap3d(SHAPES, heights, degrees);
    expect(blocks.map((b) => b.ward).sort()).toEqual([...wards].sort());
  });

  it("北の青葉区と南の金沢区の前後が、半分回すと入れ替わる", () => {
    const aobaFirst = (degrees: number) => {
      const names = buildWardMap3d(SHAPES, heights, degrees).blocks.map(
        (b) => b.ward
      );
      return names.indexOf("青葉区") < names.indexOf("金沢区");
    };
    expect(aobaFirst(0)).toBe(true);
    expect(aobaFirst(180)).toBe(false);
  });

  it("高さは件数に比例する", () => {
    const labelY = (h: typeof heights, ward: string) =>
      buildWardMap3d([north, south], h, 0).blocks.find((b) => b.ward === ward)
        ?.label.y ?? 0;
    const heightOf = (ward: string) =>
      labelY(flat, ward) - labelY(heights, ward);
    expect(heightOf("北区")).toBeGreaterThan(0);
    expect(heightOf("南区")).toBe(heightOf("北区") * 2);
  });

  it("平らなときは横の面を描かない", () => {
    for (const b of buildWardMap3d([north, south], flat, 0).blocks) {
      expect(b.sides).toEqual({ light: "", dark: "" });
    }
  });

  it("枠の高さをそろえれば、低い年でも絵の枠は変わらない", () => {
    const viewBox = (h: typeof heights) =>
      buildWardMap3d([north, south], h, 30, heights).viewBox;
    expect(viewBox(flat)).toEqual(viewBox(heights));
  });

  it("1 件も無いときや、数の無い区があっても数字が壊れない", () => {
    const map = buildWardMap3d(SHAPES, new Map(), 0);
    expect(map.blocks).toHaveLength(18);
    expect(JSON.stringify(map)).not.toMatch(/NaN|null/);
  });
});

describe("wardLevel", () => {
  it("平らが 0、いちばん高い区が 4", () => {
    expect([0, 0.19, 0.5, 1].map(wardLevel)).toEqual([0, 0, 2, 4]);
  });
});

describe("blendHeights・highest", () => {
  const low = new Map([["北区", 0.2]]);
  const high = new Map([["北区", 0.6]]);

  it("間の高さを出す", () => {
    expect(blendHeights(low, high, 0.5).get("北区")).toBeCloseTo(0.4);
    expect(blendHeights(new Map(), high, 0).get("北区")).toBe(0);
  });

  it("区ごとのいちばん高いときを選ぶ", () => {
    expect(highest([low, high, low]).get("北区")).toBe(0.6);
  });
});

describe("placeWardLabels", () => {
  const same = Object.fromEntries(SHAPES.map((s) => [s.ward, 50]));

  it("北を上にした最初の向きでは、18 区の名前が全部出る", () => {
    const { blocks, viewBox } = buildWardMap3d(SHAPES, toHeights(same, 90), 0);
    const labels = placeWardLabels(blocks, same, wardLabelSize(viewBox));
    expect(labels).toHaveLength(18);
    expect(labels.map((l) => l.name)).toContain("保土ケ谷");
  });

  it("重なるときは名前を省くが、選んだ区は出す", () => {
    const { blocks } = buildWardMap3d([north, south], heights, 0);
    const names = (selected?: string) =>
      placeWardLabels(blocks, counts, 400, selected).map((l) => l.name);
    expect(names()).toEqual(["南"]);
    expect(names("北区")).toEqual(["北"]);
  });
});

describe("wardAtPoint", () => {
  const labels = [
    { ward: "西区", name: "西", x: 0, y: 0, count: 5 },
    { ward: "中区", name: "中", x: 60, y: 0 },
  ];
  const at = (x: number, y: number, under?: string) =>
    wardAtPoint(labels, 10, { x, y }, under, { shape: 12, outside: 24 });

  it("字の上と、すぐ近くは、下に別の区の形があっても字の区", () => {
    expect(at(0, 0, "中区")).toBe("西区");
    expect(at(0, 20, "中区")).toBe("西区");
  });

  it("字が出ていない区の形の上では、字の真上のほかはその区", () => {
    expect(at(0, 0, "南区")).toBe("西区");
    expect(at(0, 15, "南区")).toBe("南区");
  });

  it("字から離れた所は、下にある形の区", () => {
    expect(at(0, 40, "中区")).toBe("中区");
  });

  it("形の外は少し遠くまで拾い、もっと遠ければ選ばない", () => {
    expect(at(0, 33)).toBe("西区");
    expect(at(0, 60)).toBeUndefined();
  });

  it("2 つの字の間では、近い方の区", () => {
    expect(at(25, 0)).toBe("西区");
    expect(at(40, 0)).toBe("中区");
  });

  it("どの向き・高さでも、字の出ている区は字を押せばその区になる", () => {
    const same = Object.fromEntries(SHAPES.map((s) => [s.ward, 50]));
    const uneven = Object.fromEntries(
      SHAPES.map((s, i) => [s.ward, (i * 37) % 90])
    );
    for (const counts of [same, uneven]) {
      for (const degrees of [0, 90, 180, 270]) {
        const { blocks, viewBox } = buildWardMap3d(
          SHAPES,
          toHeights(counts, 90),
          degrees
        );
        const size = wardLabelSize(viewBox);
        const placed = placeWardLabels(blocks, counts, size);
        const reach = { shape: size / 2, outside: size * 2 };
        for (const label of placed) {
          const picked = wardAtPoint(placed, size, label, "中区", reach);
          expect(picked).toBe(label.ward);
        }
      }
    }
  });
});

describe("placeWardLabels の件数", () => {
  const block = (ward: string, x: number, y: number) => ({
    ward,
    level: 0,
    top: "",
    sides: { light: "", dark: "" },
    label: { x, y },
  });

  it("下に件数を書く所が無い区は、名前の右に続けて書く", () => {
    const labels = placeWardLabels(
      [block("西区", 0, 0), block("中区", 0, 11), block("南区", 0, -11)],
      { 西区: 1, 中区: 2, 南区: 3 },
      10
    );
    expect(labels.find((l) => l.ward === "西区")).toMatchObject({
      count: 1,
      inline: true,
    });
    expect(labels.find((l) => l.ward === "中区")).toMatchObject({ count: 2 });
    // 名前の場所は動かさない
    expect(labels.find((l) => l.ward === "西区")).toMatchObject({ x: 0, y: 0 });
  });

  it("右に書いた件数は、字の上だけがその区になる", () => {
    const labels = [
      { ward: "西区", name: "西", x: 0, y: 0, count: 46, inline: true },
    ];
    const reach = { shape: 0, outside: 0 };
    // 「西 46」の幅は 1 + 0.25 + 0.6 × 2 = 2.45 字分
    expect(wardAtPoint(labels, 10, { x: 12, y: 0 }, "中区", reach)).toBe(
      "西区"
    );
    expect(wardAtPoint(labels, 10, { x: 13, y: 0 }, "中区", reach)).toBe(
      "中区"
    );
  });

  it("実際の 18 区は、回してもほとんどの区に件数が出る", () => {
    const same = Object.fromEntries(SHAPES.map((s) => [s.ward, 50]));
    let missing = 0;
    for (let degrees = 0; degrees < 360; degrees += 45) {
      const { blocks, viewBox } = buildWardMap3d(
        SHAPES,
        toHeights(same, 50),
        degrees
      );
      const labels = placeWardLabels(blocks, same, wardLabelSize(viewBox));
      missing += labels.filter((l) => l.count === undefined).length;
    }
    expect(missing).toBeLessThanOrEqual(8);
  });
});

describe("topWard", () => {
  it("いちばん多い区。同じ数なら先の区、全部 0 件なら無し", () => {
    expect(topWard({ 西区: 1, 中区: 3, 南区: 3 })).toBe("中区");
    expect(topWard({ 西区: 0 })).toBeUndefined();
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
