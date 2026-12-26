// 区の形を、議案の数だけ持ち上げて斜め上から見た絵にする計算（画面の部品は ward-map-3d.tsx）。
// 3D の部品は使わず、角の位置を計算して SVG の線にする。

/** 区の形。東が +x・南が +y（ward-shapes.json） */
export type WardShape = {
  ward: string;
  rings: readonly (readonly (readonly number[])[])[];
};

export type WardBlock = {
  ward: string;
  /** 色の濃さ（0 がいちばん薄い） */
  level: number;
  /** 横の面（明るい側・暗い側） */
  sides: { light: string; dark: string };
  /** 上の面 */
  top: string;
  /** 名前を置く所 */
  label: { x: number; y: number };
};

export type WardMap3d = {
  /** 奥から手前の順（この順に重ねて描く） */
  blocks: WardBlock[];
  viewBox: { x: number; y: number; width: number; height: number };
};

/** 色の濃さの段の数 */
export const WARD_LEVELS = 5;
/** いちばん多い区の高さ（地図の長い辺が 1000） */
const MAX_HEIGHT = 170;
/** 奥行きの縮め方（1 で真上から・0 で真横から） */
const TILT = 0.75;
const PADDING = 24;

type Point = { x: number; y: number };

/** 度で回す（地図の真ん中が中心） */
function rotate(p: readonly number[], degrees: number): Point {
  const t = (degrees * Math.PI) / 180;
  const [x, y] = p;
  return {
    x: x * Math.cos(t) - y * Math.sin(t),
    y: x * Math.sin(t) + y * Math.cos(t),
  };
}

const signedArea = (ring: readonly Point[]) =>
  ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length];
    return sum + (a.x * b.y - b.x * a.y) / 2;
  }, 0);

function centroid(ring: readonly Point[]): Point {
  const area = signedArea(ring);
  let x = 0;
  let y = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const cross = a.x * b.y - b.x * a.y;
    x += (a.x + b.x) * cross;
    y += (a.y + b.y) * cross;
  });
  return { x: x / (6 * area), y: y / (6 * area) };
}

/** 高さの割合（0〜1）を同じ幅で分けた段 */
export const wardLevel = (ratio: number): number =>
  Math.min(WARD_LEVELS - 1, Math.floor(ratio * WARD_LEVELS));

const edgeKey = (a: readonly number[], b: readonly number[]) =>
  [a.join(","), b.join(",")].sort().join("|");

/**
 * 奥から手前の順。となり合う区は、共通の境の手前側にある方を後に描く。
 * 順が決まらないとき（ぐるりと重なるとき）は、真ん中が奥の区から描く。
 * 区を 1 つの塊として並べるので、入り組んだ境では横の面が少しずれて見えることがある。
 */
function paintOrder(shapes: readonly WardShape[], degrees: number): number[] {
  // 境の線 → その線を持つ区と、線から見て手前側にあるか（向きと長さ）
  const edges = new Map<string, { index: number; front: number }[]>();
  const depth = shapes.map((shape, index) => {
    for (const ring of shape.rings) {
      const points = ring.map((p) => rotate(p, degrees));
      const turn = Math.sign(signedArea(points));
      ring.forEach((p, i) => {
        const next = (i + 1) % ring.length;
        const key = edgeKey(p, ring[next]);
        // 区の外を向く側が奥（画面の上）なら、この区は線の手前にある
        const front = (points[next].x - points[i].x) * turn;
        edges.set(key, [...(edges.get(key) ?? []), { index, front }]);
      });
    }
    return centroid(shape.rings[0].map((p) => rotate(p, degrees))).y;
  });

  // before[a][b] > 0 なら a が手前（b を先に描く）
  const net = new Map<string, number>();
  for (const sides of edges.values()) {
    if (sides.length !== 2) continue;
    const [a, b] = sides;
    const key = `${a.index},${b.index}`;
    const reverse = `${b.index},${a.index}`;
    net.set(key, (net.get(key) ?? 0) + a.front);
    net.set(reverse, (net.get(reverse) ?? 0) + b.front);
  }
  const waitsFor = shapes.map(() => new Set<number>());
  for (const [key, front] of net) {
    const [a, b] = key.split(",").map(Number);
    if (front > 0) waitsFor[a].add(b);
  }

  const order: number[] = [];
  const rest = new Set(shapes.map((_, i) => i));
  while (rest.size > 0) {
    const byDepth = [...rest].sort((a, b) => depth[a] - depth[b]);
    const ready = byDepth.find((i) =>
      [...waitsFor[i]].every((j) => !rest.has(j))
    );
    const next = ready ?? byDepth[0];
    order.push(next);
    rest.delete(next);
  }
  return order;
}

/** 地面の上の位置を画面の位置に（端数を落として HTML を小さくする。長い辺が 1000 なので見た目は変わらない） */
export const toScreen = (p: Point): Point => ({
  x: Math.round(p.x),
  y: Math.round(p.y * TILT),
});

/** 高さの割合を、持ち上げる長さに */
export const liftOf = (ratio: number) => Math.round(ratio * MAX_HEIGHT);

/** 区の名前 → 高さの割合（0 で平ら・1 でいちばん高い） */
export type WardHeights = ReadonlyMap<string, number>;

/** 件数を、max 件を 1 とした高さの割合にする。件数に比例させ、差を大げさに見せない */
export const toHeights = (
  counts: Readonly<Record<string, number>>,
  max: number
): WardHeights =>
  new Map(
    Object.entries(counts).map(([ward, n]) => [ward, max > 0 ? n / max : 0])
  );

/** 2 つの高さの間（ratio が 0 で from・1 で to） */
export const blendHeights = (
  from: WardHeights,
  to: WardHeights,
  ratio: number
): WardHeights =>
  new Map(
    [...to].map(([ward, end]) => {
      const start = from.get(ward) ?? 0;
      return [ward, start + (end - start) * ratio];
    })
  );

/** 区ごとの、いちばん高くなるときの高さ */
export const highest = (all: readonly WardHeights[]): WardHeights => {
  const result = new Map<string, number>();
  for (const heights of all) {
    for (const [ward, h] of heights) {
      result.set(ward, Math.max(h, result.get(ward) ?? 0));
    }
  }
  return result;
};

/**
 * @param degrees 地図を回す角度
 * @param reach 絵の枠を取る高さ。年を変えても絵の大きさが変わらないよう、いちばん高いときを渡す
 */
export function buildWardMap3d(
  shapes: readonly WardShape[],
  heights: WardHeights,
  degrees: number,
  reach: WardHeights = heights
): WardMap3d {
  const xs: number[] = [];
  const ys: number[] = [];

  const blocks = paintOrder(shapes, degrees).map((index) => {
    const { ward, rings } = shapes[index];
    const ratio = heights.get(ward) ?? 0;
    const height = liftOf(ratio);
    const full = (reach.get(ward) ?? 0) * MAX_HEIGHT;
    const sides = { light: "", dark: "" };
    let top = "";
    for (const ring of rings) {
      const points = ring.map((p) => rotate(p, degrees));
      const turn = Math.sign(signedArea(points));
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length];
        xs.push(a.x);
        // 動いているあいだも絵の大きさが変わらないよう、伸びきった高さで枠を取る
        ys.push(a.y * TILT, a.y * TILT - full);
        // 手前を向く面だけ描く（外向きの向きが画面の下）
        if ((b.x - a.x) * turn >= 0 || height === 0) return;
        const from = toScreen(a);
        const to = toScreen(b);
        const [dx, dy] = [to.x - from.x, to.y - from.y];
        const face = `M${from.x} ${from.y}l${dx} ${dy}v${-height}l${-dx} ${-dy}z`;
        const facesLeft = (b.y - a.y) * turn < 0;
        sides[facesLeft ? "light" : "dark"] += face;
      });
      const roof = points.map(toScreen).map((p) => `${p.x} ${p.y - height}`);
      top += `M${roof.join("L")}Z`;
    }
    const center = centroid(rings[0].map((p) => rotate(p, degrees)));
    return {
      ward,
      level: wardLevel(ratio),
      sides,
      top,
      label: { x: center.x, y: center.y * TILT - height },
    };
  });

  const x = Math.min(...xs) - PADDING;
  const y = Math.min(...ys) - PADDING;
  return {
    blocks,
    viewBox: {
      x,
      y,
      width: Math.max(...xs) + PADDING - x,
      height: Math.max(...ys) + PADDING - y,
    },
  };
}

/** 地図の上の字の大きさ（1rem の何倍か）。広い画面では絵に合わせて大きくする */
const LABEL_REM = 0.8125;
const LABEL_RATIO = 0.036;

/**
 * 地図の上の字の大きさ（viewBox の単位）。絵が縮んでも、画面では読める大きさを保つ。
 * @param box 絵の枠（正方形の欄に収まるように縮む）
 * @param framePx 欄の幅（px）。まだ測れないときはスマホの幅とみなす
 * @param remPx 1rem の px。「文字を大きく」で変わる
 */
export function wardLabelSize(
  box: { width: number; height: number },
  framePx = 326,
  remPx = 16
): number {
  const units = Math.max(box.width, box.height);
  return Math.max(units * LABEL_RATIO, (LABEL_REM * remPx * units) / framePx);
}

/** 次に止まる角度。回っている途中で押しても、行き先から数えるので押した回数だけ回る */
export const nextTurn = (target: number, step: number) =>
  Math.round((target + step) / Math.abs(step)) * Math.abs(step);

export type WardLabel = {
  ward: string;
  x: number;
  y: number;
  /** 地図の上では「区」を省く */
  name: string;
  /** 件数も書けるとき（ほかの字と重なるときは名前だけ） */
  count?: number;
  /** 下に件数を書く所が無いので、名前の右に続けて書く */
  inline?: boolean;
};

/** 名前と件数を 1 行に続けて書くときの字 */
const inlineText = (name: string, count: number) => `${name} ${count}`;

/** 字をずらす幅（字の大きさの何倍か。近い順に試す） */
const LABEL_SHIFTS = [0, -0.4, 0.4, -0.8, 0.8];

type Box = { left: number; right: number; top: number; bottom: number };

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** 字の幅（字の大きさの何倍か）。数字と空白は漢字より細い */
const textWidth = (text: string) =>
  [...text].reduce(
    (sum, c) => sum + (c === " " ? 0.25 : /\d/.test(c) ? 0.6 : 1),
    0
  );

/** 名前（と件数）の字が入る四角 */
function labelBox(at: Point, name: string, lines: number, size: number): Box {
  const half = (Math.max(textWidth(name), 1.2) * size) / 2;
  return {
    left: at.x - half,
    right: at.x + half,
    top: at.y - size * 0.85,
    bottom: at.y + size * (lines - 0.85),
  };
}

/**
 * 地図を押した所の区。小さな区や、高い区に隠れた区も押せるように、
 * 字の上とすぐ近くなら、下の形によらず、いちばん近い字の区とみなす。
 * 字が出ていない区（重なって省いた区）の形の上では、字の真上のほかは、その形の区にする
 * （そうしないと、見えているのに選べない区ができる）。
 * @param under 押した所に見えている区の形（無ければ undefined）
 * @param reach 字の四角から、どこまでを字の近くとみなすか（viewBox の単位）。
 *   shape は別の区の形の上（広いと、大きな区の中を押しても隣の区になる）、outside は形の外（海など）
 */
export function wardAtPoint(
  labels: readonly WardLabel[],
  size: number,
  point: Point,
  under: string | undefined,
  reach: { shape: number; outside: number }
): string | undefined {
  let best: { ward: string; distance: number } | undefined;
  for (const label of labels) {
    const box =
      label.inline && label.count !== undefined
        ? labelBox(label, inlineText(label.name, label.count), 1, size)
        : labelBox(label, label.name, label.count === undefined ? 1 : 2, size);
    const distance = Math.hypot(
      Math.max(box.left - point.x, 0, point.x - box.right),
      Math.max(box.top - point.y, 0, point.y - box.bottom)
    );
    if (!best || distance < best.distance) {
      best = { ward: label.ward, distance };
    }
  }
  if (!best) return under;
  let limit = reach.outside;
  if (under !== undefined) {
    limit = labels.some((l) => l.ward === under) ? reach.shape : 0;
  }
  return best.distance <= limit ? best.ward : under;
}

/**
 * 字が重ならないように置く。手前の区から決め、件数が下に入らなければ、名前の右に書く。
 * それでも重なるときは件数を、名前も重なるときは名前も省く。
 * 選んだ区はいつも出す。
 */
export function placeWardLabels(
  blocks: readonly WardBlock[],
  counts: Readonly<Record<string, number>>,
  size: number,
  selected?: string
): WardLabel[] {
  const taken: Box[] = [];
  const labels: WardLabel[] = [];
  const frontFirst = [...blocks].reverse();
  const ordered = [
    ...frontFirst.filter((b) => b.ward === selected),
    ...frontFirst.filter((b) => b.ward !== selected),
  ];
  const boxOf = (at: Point, name: string, lines: number) =>
    labelBox(at, name, lines, size);
  // 先に名前だけを全部の区で決めてから、空いている所に件数を足す
  for (const block of ordered) {
    const name = block.ward.replace(/区$/, "");
    // 小さな区は、少し上下にずらせば入ることがある
    const spots = LABEL_SHIFTS.map((shift) => ({
      x: block.label.x,
      y: block.label.y + shift * size,
    }));
    const free = spots.find((at) => {
      const box = boxOf(at, name, 1);
      return !taken.some((b) => overlaps(b, box));
    });
    const at = free ?? (block.ward === selected ? spots[0] : undefined);
    if (!at) continue;
    taken.push(boxOf(at, name, 1));
    labels.push({ ward: block.ward, name, ...at });
  }
  labels.forEach((label, i) => {
    const count = counts[label.ward] ?? 0;
    const isFree = (box: Box) =>
      !taken.some((b, j) => j !== i && overlaps(b, box));
    // 名前は動かさない（回しているときに字が跳ばないように）
    const below = boxOf(label, label.name, 2);
    const beside = boxOf(label, inlineText(label.name, count), 1);
    if (isFree(below)) {
      taken[i] = below;
      label.count = count;
    } else if (isFree(beside)) {
      taken[i] = beside;
      label.count = count;
      label.inline = true;
    }
  });
  return labels;
}

/** 高さの伸び方（はじめ速く、終わりはゆっくり） */
export const easeOut = (ratio: number) =>
  1 - (1 - Math.min(1, Math.max(0, ratio))) ** 3;

/** いちばん多い区（同じ数なら先に並ぶ区）。全部 0 件なら無し */
export function topWard(
  counts: Readonly<Record<string, number>>
): string | undefined {
  let best: string | undefined;
  for (const [ward, n] of Object.entries(counts)) {
    if (n > (best === undefined ? 0 : counts[best])) best = ward;
  }
  return best;
}
