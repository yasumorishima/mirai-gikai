/** 建物の形。v は 10cm きざみの東・北・高さ、f は三角形の頂点の番号 */
export type PlaceShape = { v: readonly number[]; f: readonly number[] };
export type PlaceModel = { around: PlaceShape; place: PlaceShape };
export type Vec3 = readonly [number, number, number];

/** 地面の写真の、中心から端まで（m） */
export const GROUND_REACH = 260;
export const TURN_STEP = 30;
export const ZOOM_STEP = 1.3;

const SCALE = 0.1;
/** となり合う面がこれより平らなら、間に線を引かない（向きの内積） */
const FLAT_ENOUGH = 0.9;
/** 見下ろす角度（ラジアン） */
const PITCH = 0.62;
/** 縦に見える広さの半分（ラジアン） */
const HALF_VIEW = 0.36;
const NEAR = 10;
const FAR = 1200;
const NEAREST = 130;
const FARTHEST = 620;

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

/** 面（位置と向き）と、角に引く線にする */
export function buildMesh({ v, f }: PlaceShape) {
  const points = new Float32Array(f.length * 3);
  const normals = new Float32Array(f.length * 3);
  const edges = new Map<
    string,
    { from: number; to: number; normal: Vec3; flat: boolean }
  >();
  const at = (i: number): Vec3 => [
    v[i * 3] * SCALE,
    v[i * 3 + 1] * SCALE,
    v[i * 3 + 2] * SCALE,
  ];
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

/** いちばん高い所（札を立てる所） */
export function topOf({ v }: PlaceShape): Vec3 {
  let top: Vec3 = [0, 0, 0];
  for (let i = 0; i < v.length; i += 3) {
    if (v[i + 2] * SCALE > top[2]) {
      top = [v[i] * SCALE, v[i + 1] * SCALE, v[i + 2] * SCALE];
    }
  }
  return top;
}

export type PlaceView = { yaw: number; distance: number };

/** 高い建物は、上まで入るように離れて見る */
export const firstDistance = (top: Vec3) => (top[2] > 60 ? 430 : 300);

/** 見つめる高さ。高い建物に近づいたら、上のほうが枠から出ないように見上げる */
export const lookHeight = (top: Vec3, distance: number) =>
  Math.max(Math.min(top[2] * 0.45, 45), top[2] - distance * 0.24);

export const zoomed = (distance: number, by: number) =>
  Math.min(FARTHEST, Math.max(NEAREST, distance * by));

/** 見る向きと離れ方から、画面に写すための行列（列が先） */
export function viewMatrix(
  { yaw, distance }: PlaceView,
  top: Vec3,
  aspect: number
): Float32Array {
  const turn = (yaw * Math.PI) / 180;
  const [cy, sy] = [Math.cos(turn), Math.sin(turn)];
  const [cp, sp] = [Math.cos(PITCH), Math.sin(PITCH)];
  const right: Vec3 = [cy, sy, 0];
  const up: Vec3 = [-sy * sp, cy * sp, cp];
  const back: Vec3 = [sy * cp, -cy * cp, sp];
  const eye: Vec3 = [
    top[0] * 0.6 + back[0] * distance,
    top[1] * 0.6 + back[1] * distance,
    lookHeight(top, distance) + back[2] * distance,
  ];
  const f = 1 / Math.tan(HALF_VIEW);
  const depth = (FAR + NEAR) / (NEAR - FAR);
  const move = [-dot(right, eye), -dot(up, eye), -dot(back, eye)];
  return new Float32Array([
    ...[0, 1, 2].flatMap((i) => [
      (f / aspect) * right[i],
      f * up[i],
      depth * back[i],
      -back[i],
    ]),
    (f / aspect) * move[0],
    f * move[1],
    depth * move[2] + (2 * FAR * NEAR) / (NEAR - FAR),
    -move[2],
  ]);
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
