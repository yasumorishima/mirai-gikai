/** 建物の形。v は 10cm きざみの東・北・高さ、f は三角形の頂点の番号 */
export type PlaceShape = { v: readonly number[]; f: readonly number[] };
export type PlaceModel = { around: PlaceShape; place: PlaceShape };
export type Vec3 = readonly [number, number, number];

/** 地面の写真の、中心から端まで（m） */
export const GROUND_REACH = 260;
const SCALE = 0.1;
/** となり合う面がこれより平らなら、間に線を引かない（向きの内積） */
const FLAT_ENOUGH = 0.9;
const minus = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function normalOf(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const x = minus(b, a);
  const y = minus(c, a);
  const n: Vec3 = [
    x[1] * y[2] - x[2] * y[1],
    x[2] * y[0] - x[0] * y[2],
    x[0] * y[1] - x[1] * y[0],
  ];
  const length = Math.hypot(...n) || 1;
  return [n[0] / length, n[1] / length, n[2] / length];
}

const isShape = (value: unknown): value is PlaceShape => {
  if (typeof value !== "object" || value === null) return false;
  const { v, f } = value as Partial<PlaceShape>;
  return (
    Array.isArray(v) &&
    Array.isArray(f) &&
    v.length % 3 === 0 &&
    f.length % 3 === 0
  );
};

/** 読んだファイルが、建物の形のデータか（途中で切れたものなどを描かない） */
export const isPlaceModel = (value: unknown): value is PlaceModel => {
  if (typeof value !== "object" || value === null) return false;
  const { around, place } = value as Partial<PlaceModel>;
  return isShape(around) && isShape(place) && place.f.length > 0;
};

/** つながった形（1棟ずつ）に分け、頂点ごとに、その形の番号を返す */
function partsOf({ v, f }: PlaceShape): number[] {
  const parent = Array.from({ length: v.length / 3 }, (_, i) => i);
  const rootOf = (i: number) => {
    let root = i;
    while (parent[root] !== root) root = parent[root];
    let at = i;
    while (parent[at] !== root) [parent[at], at] = [root, parent[at]];
    return root;
  };
  for (let i = 0; i < f.length; i += 3) {
    parent[rootOf(f[i + 1])] = rootOf(f[i]);
    parent[rootOf(f[i + 2])] = rootOf(f[i]);
  }
  return parent.map((_, i) => rootOf(i));
}

/** 頂点ごとに、その棟の真ん中を返す */
export function middlesOf(shape: PlaceShape): (readonly [number, number])[] {
  const { v } = shape;
  const parts = partsOf(shape);
  const sums = new Map<number, [number, number, number]>();
  parts.forEach((part, i) => {
    const sum = sums.get(part) ?? [0, 0, 0];
    sum[0] += v[i * 3] * SCALE;
    sum[1] += v[i * 3 + 1] * SCALE;
    sum[2] += 1;
    sums.set(part, sum);
  });
  const middles = new Map(
    [...sums].map(([root, [x, y, n]]) => [root, [x / n, y / n] as const])
  );
  return parts.map((part) => middles.get(part) ?? [0, 0]);
}

type Spot = readonly [number, number];
const crossOf = (o: Spot, a: Spot, b: Spot) =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** 点を全部囲む、へこみの無い形（左回り） */
function hullOf(points: readonly Spot[]): Spot[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Spot[]) => {
    const line: Spot[] = [];
    for (const p of list) {
      while (
        line.length > 1 &&
        crossOf(line[line.length - 2], line[line.length - 1], p) <= 0
      ) {
        line.pop();
      }
      line.push(p);
    }
    return line.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** 細かい形のある所を記す範囲（真ん中からの m）と、升目の数（1 辺） */
export const COVER_REACH = 420;
export const COVER_SIZE = 280;

/**
 * 細かい形の建物がある所を 255 にした升目（南西の角から東へ、北へ）。
 * 箱の形は、ここに真ん中がある分だけ描かない。細かい形の無い建物は、箱のまま残る
 */
export function coverOf(
  shapes: readonly { shape: PlaceShape; reach: number }[]
) {
  const cover = new Uint8Array(COVER_SIZE * COVER_SIZE);
  const cell = (COVER_REACH * 2) / COVER_SIZE;
  const cellOf = (m: number) => Math.floor((m + COVER_REACH) / cell);
  const metersOf = (i: number) => (i + 0.5) * cell - COVER_REACH;
  const inCover = (i: number) => i >= 0 && i < COVER_SIZE;
  for (const { shape, reach } of shapes) {
    const middles = middlesOf(shape);
    const parts = new Map<number, Spot[]>();
    partsOf(shape).forEach((part, i) => {
      if (Math.hypot(...middles[i]) >= reach) return;
      const points = parts.get(part) ?? [];
      points.push([shape.v[i * 3] * SCALE, shape.v[i * 3 + 1] * SCALE]);
      parts.set(part, points);
    });
    for (const [part, points] of parts) {
      const hull = hullOf(points);
      const [columns, rows] = [0, 1].map((k) =>
        points.map((p) => cellOf(p[k]))
      );
      for (let j = Math.min(...rows); j <= Math.max(...rows); j++) {
        for (let i = Math.min(...columns); i <= Math.max(...columns); i++) {
          if (!inCover(i) || !inCover(j)) continue;
          const at: Spot = [metersOf(i), metersOf(j)];
          const inside = hull.every(
            (p, k) => crossOf(p, hull[(k + 1) % hull.length], at) >= 0
          );
          if (inside) cover[j * COVER_SIZE + i] = 255;
        }
      }
      // 升目より小さい建物も落とさない
      const [i, j] = middles[part].map(cellOf);
      if (inCover(i) && inCover(j)) cover[j * COVER_SIZE + i] = 255;
    }
  }
  return cover;
}

/** 坂の下の側が浮かないように、足元を埋める深さ（m） */
const FOOT = 6;

/**
 * 面（位置と向き）と、角に引く線にする。
 * groundAt を渡すと、1棟ずつ（輪は頂点ごとに）その所の地面の高さに置き、reach より外の棟は除く
 */
export function buildMesh(
  shape: PlaceShape,
  {
    groundAt = () => 0,
    reach = Number.POSITIVE_INFINITY,
    drape = false,
  }: {
    groundAt?: (x: number, y: number) => number;
    reach?: number;
    drape?: boolean;
  } = {}
) {
  const { v } = shape;
  const middles = middlesOf(shape);
  const f = shape.f.filter((_, i) => {
    const [x, y] = middles[shape.f[i - (i % 3)]];
    return Math.hypot(x, y) < reach;
  });
  const points = new Float32Array(f.length * 3);
  const normals = new Float32Array(f.length * 3);
  const edges = new Map<
    string,
    { from: number; to: number; normal: Vec3; flat: boolean }
  >();
  const at = (i: number): Vec3 => {
    const [x, y, z] = [0, 1, 2].map((k) => v[i * 3 + k] * SCALE);
    if (drape) return [x, y, z + groundAt(x, y)];
    const foot = Number.isFinite(reach) && z < 0.3 ? -FOOT : 0;
    return [x, y, z + foot + groundAt(...middles[i])];
  };
  for (let i = 0; i < f.length; i += 3) {
    const corners = [f[i], f[i + 1], f[i + 2]];
    const [a, b, c] = corners.map(at);
    const normal = normalOf(a, b, c);
    [a, b, c].forEach((point, k) => {
      points.set(point, (i + k) * 3);
      normals.set(normal, (i + k) * 3);
    });
    corners.forEach((from, k) => {
      const to = corners[(k + 1) % 3];
      const key = from < to ? `${from}_${to}` : `${to}_${from}`;
      const edge = edges.get(key);
      if (edge) edge.flat = dot(edge.normal, normal) > FLAT_ENOUGH;
      else edges.set(key, { from, to, normal, flat: false });
    });
  }
  const lines = [...edges.values()]
    .filter((edge) => !edge.flat)
    .flatMap(({ from, to }) => [...at(from), ...at(to)]);
  return { points, normals, lines: new Float32Array(lines) };
}

/** 画面の左上からの割合（0〜1） */
export function toScreen(matrix: Float32Array, point: Vec3) {
  const row = (i: number) =>
    matrix[i] * point[0] +
    matrix[4 + i] * point[1] +
    matrix[8 + i] * point[2] +
    matrix[12 + i];
  const w = row(3);
  return { x: (row(0) / w + 1) / 2, y: (1 - row(1) / w) / 2 };
}

const SIDES = ["南", "南東", "東", "北東", "北", "北西", "西", "南西"];

/** どちらの空から見ているか */
export const seenFrom = (yaw: number) =>
  SIDES[((Math.round(yaw / 45) % 8) + 8) % 8];

/** 「#rrggbb」（縮めた「#rgb」も）を 0〜1 の 3 つの数にする */
export function toRgb(hex: string): Vec3 {
  const digits = hex.trim().replace("#", "");
  // CSS を小さくするときに、#ffffff は #fff に縮められる
  const full = digits.length === 3 ? digits.replace(/./g, "$&$&") : digits;
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n)) return [0.5, 0.5, 0.5];
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
