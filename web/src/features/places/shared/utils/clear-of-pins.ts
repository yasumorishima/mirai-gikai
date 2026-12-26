type Point = { x: number; y: number };

/** 字を動かす候補（字の大きさの倍数） */
const NUDGE_X = [-1, -0.5, 0, 0.5, 1];
const NUDGE_Y = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3];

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
