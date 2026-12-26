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
/** 字を動かす候補（字の大きさの倍数） */
const NUDGE_X = [-1, -0.5, 0, 0.5, 1];
const NUDGE_Y = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3];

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

/**
 * 区の名前を、自分の区の中で、印にもほかの名前にも重ならない近い所へずらす。
 * x は字の真ん中、y は字の下。isHome は、字の真ん中が自分の区の中か
 */
export function clearOfPins<T extends Point & { name: string }>(
  labels: readonly T[],
  pins: readonly Point[],
  size: number,
  pinSize: number,
  isHome: (label: T, middle: Point) => boolean
): T[] {
  const placed = [...labels];
  const gap = (a: Point & { name: string }, b: Point & { name: string }) =>
    Math.abs(a.x - b.x) < ((a.name.length + b.name.length) / 2) * size &&
    Math.abs(a.y - b.y) < size;
  const covers = (label: Point & { name: string }, pin: Point) =>
    Math.abs(pin.x - label.x) < (label.name.length / 2) * size + pinSize &&
    Math.abs(pin.y - (label.y - size * 0.35)) < size * 0.5 + pinSize;
  labels.forEach((label, i) => {
    const cost = (at: T) =>
      placed.filter((other, j) => j !== i && gap(at, other)).length * 100 +
      (isHome(label, { x: at.x, y: at.y - size * 0.35 }) ? 0 : 60) +
      pins.filter((pin) => covers(at, pin)).length * 10 +
      Math.hypot(at.x - label.x, at.y - label.y) / size;
    const spots = NUDGE_X.flatMap((dx) =>
      NUDGE_Y.map((dy) => ({
        ...label,
        x: label.x + dx * size,
        y: label.y + dy * size,
      }))
    );
    placed[i] = spots.reduce((best, at) => (cost(at) < cost(best) ? at : best));
  });
  return placed;
}
