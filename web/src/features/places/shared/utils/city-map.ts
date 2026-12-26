import wardShapes from "@/features/bills/shared/data/ward-shapes.json";
import {
  buildWardMap3d,
  liftOf,
  toScreen,
  type WardShape,
} from "@/features/bills/shared/utils/ward-map-3d";

const SHAPES = wardShapes as WardShape[];
/** 地図の板の厚み（どの区も同じ。高さに意味は無い） */
const THICKNESS = 0.16;
/** 地面の写真（city.webp）が覆う範囲。区の形と同じ座標で、真ん中が 0 */
const GROUND = { x: 384.24, y: 504 };

/** 横浜市を斜め上から見た板。写真を上の面に張り、場所の印を置く */
export function buildCityMap() {
  const { blocks, viewBox } = buildWardMap3d(
    SHAPES,
    new Map(SHAPES.map(({ ward }) => [ward, THICKNESS])),
    0
  );
  const from = toScreen({ x: -GROUND.x, y: -GROUND.y });
  const to = toScreen({ x: GROUND.x, y: GROUND.y });
  const lift = liftOf(THICKNESS);
  return {
    blocks,
    viewBox,
    ground: {
      x: from.x,
      y: from.y - lift,
      width: to.x - from.x,
      height: to.y - from.y,
    },
  };
}

export type CityMap = ReturnType<typeof buildCityMap>;

/** 場所の位置を、板の上の画面の位置に */
export function pinAt([x, y]: readonly [number, number]) {
  const p = toScreen({ x, y });
  return { x: p.x, y: p.y - liftOf(THICKNESS) };
}

type Point = { x: number; y: number };

/** 上の面の線（"M1 2L3 4…Z"）の中に入っているか */
export function isOnTop({ x, y }: Point, top: string): boolean {
  return top
    .split("Z")
    .filter(Boolean)
    .some((ring) => {
      const points = ring
        .slice(1)
        .split("L")
        .map((p) => p.split(" ").map(Number));
      return points.reduce((odd, [ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        const crosses =
          ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
        return crosses ? !odd : odd;
      }, false);
    });
}
