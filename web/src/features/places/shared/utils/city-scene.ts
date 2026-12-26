import { toScreen as project, type Vec3 } from "./place-scene";

/**
 * 1 棟の大きさ（バイト）。東・北（0.5m きざみ）、幅・奥行き・向き・高さ。
 * 向きのいちばん下の桁は、議案の建物の印
 */
export const BUILDING_BYTES = 8;
/** 幅と奥行き、高さの、いちばん大きい値（m）。小さい所を細かく刻むため、割合の 2 乗で入れてある */
export const MAX_SIDE = 1000;
export const MAX_HEIGHT = 300;
/** 建物を分けて読む升目の一辺（m） */
export const TILE_SIZE = 2000;
/** 区の形・場所の座標（いちばん長い辺が 1000）の 1 つ分（m） */
const MAP_UNIT = 31.066;
/** 区の形の座標の真ん中（m） */
const MAP_CENTER = { x: 2285.5, y: 279 };

const HEAD_BYTES = 24;
const TILE_BYTES = 8;

export const NEAREST = 220;
export const FARTHEST = 60000;
/** これより近づいたら、小さい建物も読む（m） */
export const DETAIL_DISTANCE = 6500;
/** 小さい建物まで描く升目の数。端末が重くならないように、見ている所に近いものだけ */
export const DETAIL_TILES = 14;
/** これより近づいたら、議案の場所のまわりを細かい形と写真に替える（m） */
export const CLOSE_DISTANCE = 2500;
/** 細かい形に替える範囲（場所の真ん中からの m） */
export const CLOSE_REACH = 235;
/** 縦に見える広さの半分（ラジアン） */
const HALF_VIEW = 0.36;

/** 区の形の、ひと続きの線（city.webp と同じ座標） */
export type Ring = readonly (readonly number[])[];
export type Meters = { x: number; y: number };
/** 見ている所（x・y）、離れ方（m）、向き（度） */
export type CityView = Meters & { distance: number; yaw: number };
export type CityTile = {
  key: string;
  /** 左下の角（m） */
  x: number;
  y: number;
  /** 遠くから見える建物の、始まりの番号と数 */
  start: number;
  count: number;
  /** 近づいたら読む、小さい建物の数 */
  small: number;
};
export type CityModel = {
  tiles: readonly CityTile[];
  ground: {
    columns: number;
    rows: number;
    x: number;
    y: number;
    cell: number;
    heights: Uint8Array;
  };
  buildings: Uint8Array;
};

/** city.bin を読む。途中で切れているときは Error を投げる */
export function readCity(buffer: ArrayBuffer): CityModel {
  const [columns, rows, x, y, cell, count] = new Int32Array(buffer, 0, 6);
  const heightsAt = HEAD_BYTES + count * TILE_BYTES;
  const buildingsAt = Math.ceil((heightsAt + columns * rows) / 8) * 8;
  const table = new Uint16Array(buffer, HEAD_BYTES, count * 4);
  let start = 0;
  const tiles = Array.from({ length: count }, (_, i): CityTile => {
    const [cx, cy, large, small] = table.subarray(i * 4, i * 4 + 4);
    const tile = {
      key: `${cx}-${cy}`,
      x: x + cx * TILE_SIZE,
      y: y + cy * TILE_SIZE,
      start,
      count: large,
      small,
    };
    start += large;
    return tile;
  });
  if (buffer.byteLength !== buildingsAt + start * BUILDING_BYTES) {
    throw new Error("市全体の立体のデータが、途中で切れています");
  }
  return {
    tiles,
    ground: {
      columns,
      rows,
      x,
      y,
      cell,
      heights: new Uint8Array(buffer, heightsAt, columns * rows),
    },
    buildings: new Uint8Array(buffer, buildingsAt),
  };
}

/** 地面の高さ（m）。升目の間は、なだらかにつなぐ */
export function groundHeight(
  { columns, rows, x, y, cell, heights }: CityModel["ground"],
  at: Meters
) {
  const clamp = (v: number, last: number) => Math.min(last, Math.max(0, v));
  const cx = clamp((at.x - x) / cell, columns - 1);
  const cy = clamp((at.y - y) / cell, rows - 1);
  const [i, j] = [
    Math.min(Math.floor(cx), columns - 2),
    Math.min(Math.floor(cy), rows - 2),
  ];
  const [u, v] = [cx - i, cy - j];
  const h = (di: number, dj: number) => heights[(j + dj) * columns + i + di];
  return (
    (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) +
    (h(0, 1) * (1 - u) + h(1, 1) * u) * v
  );
}

/** 建物ごとの、足元の高さ */
export function groundsOf(ground: CityModel["ground"], buildings: Uint8Array) {
  const places = new Uint16Array(
    buildings.buffer,
    buildings.byteOffset,
    buildings.byteLength / 2
  );
  return Float32Array.from({ length: places.length / 4 }, (_, i) =>
    groundHeight(ground, {
      x: ground.x + places[i * 4] / 2,
      y: ground.y + places[i * 4 + 1] / 2,
    })
  );
}

/**
 * 議案の建物の印（向きの、いちばん下の桁）が付いた箱を、どの場所のものかで塗り分けるための番号。
 * いちばん近い場所の shade を使う（印の無い箱は 0）
 */
export function shadesOf(
  ground: CityModel["ground"],
  buildings: Uint8Array,
  spots: readonly (Meters & { shade: number })[]
) {
  const places = new DataView(
    buildings.buffer,
    buildings.byteOffset,
    buildings.byteLength
  );
  return Uint8Array.from({ length: buildings.length / 8 }, (_, i) => {
    if ((buildings[i * 8 + 6] & 1) === 0) return 0;
    const x = ground.x + places.getUint16(i * 8, true) / 2;
    const y = ground.y + places.getUint16(i * 8 + 2, true) / 2;
    let best = { away: Number.POSITIVE_INFINITY, shade: 0 };
    for (const spot of spots) {
      const away = Math.hypot(spot.x - x, spot.y - y);
      if (away < best.away) best = { away, shade: spot.shade };
    }
    return best.shade;
  });
}

/** 区の形・場所の座標（東と南がプラス）を、m（東と北がプラス）に */
export const toMeters = ([x, y]: readonly number[]): Meters => ({
  x: MAP_CENTER.x + x * MAP_UNIT,
  y: MAP_CENTER.y - y * MAP_UNIT,
});

/** 0（いちばん近い）〜1（市の全体が入る） */
const farness = (distance: number) =>
  Math.min(1, Math.max(0, Math.log(distance / 3000) / Math.log(40000 / 3000)));

/** 遠くからでも起伏と建物が分かるように、離れるほど高さを大きく描く（倍） */
export const heightScale = (distance: number) => 1 + farness(distance) * 5;

/** 見下ろす角度（ラジアン）。離れるほど、少し真上に近づける */
export const pitchOf = (distance: number) => 0.6 + farness(distance) * 0.12;

/** 市の全体を見るときの、まん中 */
const WHOLE_CENTER = { x: MAP_CENTER.x, y: MAP_CENTER.y - 1500 };
/** まん中から動かせる幅（m） */
const ROOM = { x: 11815, y: 15530 };

/** 見られる範囲に収める。離れるほどまん中に寄せ、縮めきると市の全体がまん中に来る */
export function clampView(view: CityView, nearest = NEAREST): CityView {
  const distance = Math.min(FARTHEST, Math.max(nearest, view.distance));
  const free = Math.min(1, Math.max(0.1, (38000 - distance) / 24000));
  const near = (v: number, middle: number, room: number) =>
    Math.min(middle + room, Math.max(middle - room, v));
  // 近くでは市の端まで、遠くでは市のまん中だけ
  const middle = { x: MAP_CENTER.x, y: MAP_CENTER.y - 1500 * (1 - free) };
  return {
    x: near(view.x, middle.x, ROOM.x * free),
    y: near(view.y, middle.y, ROOM.y * free),
    distance,
    yaw: view.yaw,
  };
}

/** 市の全体が入る見方。枠が細いほど離れる */
export const wholeCity = (aspect: number): CityView => ({
  ...WHOLE_CENTER,
  distance: Math.min(FARTHEST, Math.max(33000, 34500 / Math.min(aspect, 1))),
  yaw: 0,
});

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function axesOf({ yaw, distance }: CityView) {
  const turn = (yaw * Math.PI) / 180;
  const pitch = pitchOf(distance);
  const [cy, sy] = [Math.cos(turn), Math.sin(turn)];
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const right: Vec3 = [cy, sy, 0];
  const up: Vec3 = [-sy * sp, cy * sp, cp];
  const back: Vec3 = [sy * cp, -cy * cp, sp];
  return { right, up, back };
}

/**
 * 見ている所を原点にした行列（列が先）。
 * 大きい座標のまま計算すると、近づいたときに絵がふるえるため
 */
export function cityMatrix(view: CityView, look: number, aspect: number) {
  const { right, up, back } = axesOf(view);
  // 近くでは、手前の高い建物が切れないように、すぐ前から描く
  const near = view.distance * (view.distance < 3000 ? 0.05 : 0.2);
  const far = view.distance * 3;
  const f = 1 / Math.tan(HALF_VIEW);
  const depth = (far + near) / (near - far);
  const eye: Vec3 = [
    back[0] * view.distance,
    back[1] * view.distance,
    look + back[2] * view.distance,
  ];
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
    depth * move[2] + (2 * far * near) / (near - far),
    -move[2],
  ]);
}

/** 画面の中の位置（左上からの割合）にある、地面の所 */
export function groundUnder(
  view: CityView,
  aspect: number,
  at: { x: number; y: number }
): Meters {
  const { right, up, back } = axesOf(view);
  const t = Math.tan(HALF_VIEW);
  const [sx, sy] = [(at.x * 2 - 1) * t * aspect, (1 - at.y * 2) * t];
  const ray = [0, 1, 2].map((i) => right[i] * sx + up[i] * sy - back[i]);
  // 地平線より上は無い（見下ろす角度が、見える広さの半分より大きいため）
  const reach = (back[2] * view.distance) / -ray[2];
  return {
    x: view.x + back[0] * view.distance + ray[0] * reach,
    y: view.y + back[1] * view.distance + ray[1] * reach,
  };
}

/** 指やマウスで「つかんだ地面」が、指の下に付いてくるように動かす */
export function follow(
  view: CityView,
  aspect: number,
  grabbed: Meters,
  at: { x: number; y: number }
): CityView {
  const under = groundUnder(view, aspect, at);
  return clampView({
    ...view,
    x: view.x + grabbed.x - under.x,
    y: view.y + grabbed.y - under.y,
  });
}

/** 見ている所にいちばん近い、細かく見せる場所 */
export function closeSpot<T extends Meters>(
  spots: readonly T[],
  view: CityView
): T | undefined {
  if (view.distance > CLOSE_DISTANCE) return undefined;
  const away = ({ x, y }: Meters) => Math.hypot(x - view.x, y - view.y);
  const [nearest] = [...spots].sort((a, b) => away(a) - away(b));
  return nearest && away(nearest) < view.distance + CLOSE_REACH
    ? nearest
    : undefined;
}

/** そこで、いちばん近づける離れ方。高い塔は、上と札が枠に残る所まで */
export function nearestAt(
  spots: readonly { pin: Meters; top: number }[],
  { x, y }: Meters
) {
  const tops = spots
    .filter(({ pin }) => Math.hypot(pin.x - x, pin.y - y) < 150)
    .map(({ top }) => top * 4);
  return Math.max(NEAREST, ...tops);
}

/** 起伏に沿わせる、四角い敷物（真ん中からの m と、地面の高さ） */
export function buildPatch(
  ground: CityModel["ground"],
  center: Meters,
  reach: number
) {
  const parts = 26;
  const step = (reach * 2) / parts;
  const at = (i: number, j: number): Vec3 => {
    const [x, y] = [i * step - reach, j * step - reach];
    return [x, y, groundHeight(ground, { x: center.x + x, y: center.y + y })];
  };
  const points: number[] = [];
  for (let j = 0; j < parts; j++) {
    for (let i = 0; i < parts; i++) {
      const [a, b, c, d] = [
        at(i, j),
        at(i + 1, j),
        at(i + 1, j + 1),
        at(i, j + 1),
      ];
      points.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  return new Float32Array(points);
}

/** 画面の外でも、背の高い建物の先が見えるかもしれない幅（m） */
const TALL_MARGIN = 300;

/** 画面に入る升目。見ている所に近い順 */
export function tilesInView(
  tiles: readonly CityTile[],
  view: CityView,
  aspect: number
) {
  const { right, up, back } = axesOf(view);
  const t = Math.tan(HALF_VIEW);
  const seen = ({ x, y }: CityTile) => {
    const corners = [0, TILE_SIZE].flatMap((dx) =>
      [0, TILE_SIZE].map((dy) => {
        const at: Vec3 = [x + dx - view.x, y + dy - view.y, 0];
        const depth = view.distance - dot(back, at);
        return { across: dot(right, at), over: dot(up, at), depth };
      })
    );
    // 四隅が全部、画面の同じ側の外にある升目だけを外す
    const out = (test: (c: (typeof corners)[number]) => boolean) =>
      corners.every(test);
    return !(
      out((c) => c.across > c.depth * t * aspect + TALL_MARGIN) ||
      out((c) => c.across < -c.depth * t * aspect - TALL_MARGIN) ||
      out((c) => c.over > c.depth * t + TALL_MARGIN) ||
      out((c) => c.over < -c.depth * t - TALL_MARGIN)
    );
  };
  const away = ({ x, y }: CityTile) =>
    Math.hypot(x + TILE_SIZE / 2 - view.x, y + TILE_SIZE / 2 - view.y);
  return tiles.filter(seen).sort((a, b) => away(a) - away(b));
}

/** 地面に張る面。写真を張る位置は、頂点の東・北から計算する */
export function buildGround({
  columns,
  rows,
  x,
  y,
  cell,
  heights,
}: CityModel["ground"]) {
  const points = new Float32Array(columns * rows * 3);
  heights.forEach((h, i) => {
    points[i * 3] = x + (i % columns) * cell;
    points[i * 3 + 1] = y + Math.floor(i / columns) * cell;
    points[i * 3 + 2] = h;
  });
  const faces = new Uint32Array((columns - 1) * (rows - 1) * 6);
  let k = 0;
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < columns - 1; i++) {
      const a = j * columns + i;
      faces.set(
        [a, a + 1, a + columns + 1, a, a + columns + 1, a + columns],
        k
      );
      k += 6;
    }
  }
  return { points, faces };
}

/** 区の境目の線と、市の端の厚み */
export function buildBorders(
  rings: readonly Ring[],
  ground: CityModel["ground"],
  bottom: number
) {
  const lines: number[] = [];
  const walls: number[] = [];
  for (const ring of rings) {
    // 地面の起伏に沿うように、長い辺は升目の大きさで区切る
    const points = ring.flatMap((from, i) => {
      const a = toMeters(from);
      const b = toMeters(ring[(i + 1) % ring.length]);
      const parts = Math.max(
        1,
        Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / ground.cell)
      );
      return Array.from({ length: parts }, (_, k): Vec3 => {
        const at = {
          x: a.x + ((b.x - a.x) * k) / parts,
          y: a.y + ((b.y - a.y) * k) / parts,
        };
        return [at.x, at.y, groundHeight(ground, at)];
      });
    });
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      lines.push(...a, ...b);
      walls.push(...a, ...b, b[0], b[1], bottom);
      walls.push(...a, b[0], b[1], bottom, a[0], a[1], bottom);
    });
  }
  return { lines: new Float32Array(lines), walls: new Float32Array(walls) };
}

/** 先に置いた札に重なる札を外す。前にあるものほど先に置く */
export function withoutOverlap<
  T extends { x: number; y: number; width: number; height: number },
>(labels: readonly T[]): T[] {
  const placed: T[] = [];
  for (const label of labels) {
    const hit = placed.some(
      (other) =>
        Math.abs(other.x - label.x) < (other.width + label.width) / 2 &&
        Math.abs(other.y - label.y) < (other.height + label.height) / 2
    );
    if (!hit) placed.push(label);
  }
  return placed;
}

export { project };

/** 区の真ん中と、全体が入る離れ方 */
export function wardSpot(
  rings: readonly Ring[]
): Meters & { distance: number } {
  // 島などで分かれた区は、いちばん点の多い（海岸線の長い）陸を使う
  const ring = [...rings].sort((a, b) => b.length - a.length)[0].map(toMeters);
  const [xs, ys] = [ring.map((p) => p.x), ring.map((p) => p.y)];
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  return {
    x: (x0 + x1) / 2,
    y: (y0 + y1) / 2,
    distance: Math.max(x1 - x0, y1 - y0) * 1.5,
  };
}

/** なめらかに移る途中の見方。離れ方は、比で変える（遠くでも近くでも同じ速さに見える） */
export function between(from: CityView, to: CityView, t: number): CityView {
  const mix = (a: number, b: number) => a + (b - a) * t;
  return {
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    yaw: mix(from.yaw, to.yaw),
    distance: from.distance * (to.distance / from.distance) ** t,
  };
}
