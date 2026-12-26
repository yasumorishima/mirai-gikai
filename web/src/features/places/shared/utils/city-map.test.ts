import { describe, expect, it } from "vitest";
import wardShapes from "@/features/bills/shared/data/ward-shapes.json";
import { buildCityMap, isOnTop, pinAt } from "./city-map";
import { clearOfPins } from "./clear-of-pins";
import { PLACES } from "./places";

type Ring = number[][];
const ringsOf = (ward: string) =>
  (wardShapes.find((s) => s.ward === ward)?.rings ?? []) as Ring[];

const inside = ([x, y]: readonly number[], ring: Ring) =>
  ring.reduce((odd, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    const crosses =
      ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
    return crosses ? !odd : odd;
  }, false);

const distance = ([x, y]: readonly number[], ring: Ring) =>
  Math.min(
    ...ring.map(([ax, ay], i) => {
      const [bx, by] = ring[(i + 1) % ring.length];
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.max(
        0,
        Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
      );
      return Math.hypot(x - ax - dx * t, y - ay - dy * t);
    })
  );

describe("場所の位置", () => {
  // 区の形は簡単にしてあるので、境のそばは少し（約 300m）外に出ることがある
  it.each(
    PLACES.map((p) => [p.name, p] as const)
  )("%s は、その区の中にある", (_, { ward, at }) => {
    const rings = ringsOf(ward);
    const off = rings.some((ring) => inside(at, ring))
      ? 0
      : Math.min(...rings.map((ring) => distance(at, ring)));
    expect(off).toBeLessThan(10);
  });
});

describe("buildCityMap", () => {
  it("写真と印が、絵の枠の中に入る", () => {
    const { viewBox: box, ground, blocks } = buildCityMap();
    expect(blocks).toHaveLength(18);
    expect(ground.y).toBeGreaterThanOrEqual(box.y);
    expect(ground.x + ground.width).toBeLessThanOrEqual(box.x + box.width);
    for (const { at } of PLACES) {
      const { x, y } = pinAt(at);
      expect(x).toBeGreaterThan(box.x);
      expect(x).toBeLessThan(box.x + box.width);
      expect(y).toBeGreaterThan(box.y);
      expect(y).toBeLessThan(box.y + box.height);
    }
  });
});

describe("clearOfPins", () => {
  const label = { name: "瀬谷", x: 0, y: 0 };
  it("印が無ければ動かさない", () => {
    expect(clearOfPins([label], [], 20, 6, () => true)).toEqual([label]);
  });
  it("印に重なる名前を、近い所へずらす", () => {
    const [moved] = clearOfPins([label], [{ x: 0, y: -7 }], 20, 6, () => true);
    expect(Math.abs(moved.y)).toBeGreaterThan(10);
    expect(Math.hypot(moved.x, moved.y)).toBeLessThanOrEqual(40);
  });
  it("印に重なっても、自分の区の外へは出さない", () => {
    const only = (_: unknown, p: { y: number }) => p.y > -10 && p.y < 0;
    const [kept] = clearOfPins([label], [{ x: 0, y: -7 }], 20, 6, only);
    expect(kept.y).toBe(0);
  });
  it("印をよけても、ほかの名前には重ねない", () => {
    const below = { name: "泉", x: 0, y: 25 };
    const [moved] = clearOfPins(
      [label, below],
      [{ x: 0, y: -7 }],
      20,
      6,
      () => true
    );
    expect(moved.y).toBeLessThan(0);
  });
});

describe("isOnTop", () => {
  it("いくつかに分かれた区でも、中か外かが分かる", () => {
    const top = "M0 0L10 0L10 10L0 10ZM20 0L30 0L30 10L20 10Z";
    expect(isOnTop({ x: 5, y: 5 }, top)).toBe(true);
    expect(isOnTop({ x: 25, y: 5 }, top)).toBe(true);
    expect(isOnTop({ x: 15, y: 5 }, top)).toBe(false);
  });
});
