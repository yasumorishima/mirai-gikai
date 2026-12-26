import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  between,
  type CityView,
  cityMatrix,
  clampView,
  FARTHEST,
  follow,
  groundHeight,
  groundUnder,
  heightScale,
  NEAREST,
  project,
  readCity,
  tilesInView,
  toMeters,
  wardSpot,
  wholeCity,
  withoutOverlap,
} from "./city-scene";
import { PLACES } from "./places";

const file = readFileSync("public/places/city/city.bin");
const buffer = file.buffer.slice(
  file.byteOffset,
  file.byteOffset + file.byteLength
) as ArrayBuffer;
const city = readCity(buffer);
const view: CityView = { x: 5000, y: 1000, distance: 1500, yaw: 40 };

describe("readCity", () => {
  it("升目の数と、建物の数が合う", () => {
    const last = city.tiles[city.tiles.length - 1];
    expect(city.buildings.length / 8).toBe(last.start + last.count);
    expect(city.ground.heights.length).toBe(
      city.ground.columns * city.ground.rows
    );
  });
  it("途中で切れたデータは受け付けない", () => {
    expect(() => readCity(buffer.slice(0, -8))).toThrow();
  });
  it("小さい建物のファイルが、書いてある数だけある", () => {
    for (const tile of city.tiles.filter((t) => t.small > 0)) {
      const small = readFileSync(`public/places/city/${tile.key}.bin`);
      expect(small.length, tile.key).toBe(tile.small * 8);
    }
  });
  it("建物を青く塗る場所には、近くに印の付いた建物がある", () => {
    const places = new Uint16Array(
      buffer,
      city.buildings.byteOffset,
      city.buildings.length / 2
    );
    const marked = Array.from({ length: places.length / 4 }, (_, i) => i)
      .filter((i) => city.buildings[i * 8 + 6] % 2 === 1)
      .map((i) => ({
        x: city.ground.x + places[i * 4] / 2,
        y: city.ground.y + places[i * 4 + 1] / 2,
      }));
    for (const place of PLACES.filter((p) => p.shape !== "spot")) {
      const at = toMeters(place.at);
      const away = Math.min(
        ...marked.map((m) => Math.hypot(m.x - at.x, m.y - at.y))
      );
      expect(away, place.id).toBeLessThan(150);
    }
  });
});

describe("groundHeight", () => {
  const ground = {
    columns: 2,
    rows: 2,
    x: 0,
    y: 0,
    cell: 100,
    heights: new Uint8Array([0, 10, 20, 30]),
  };
  it("升目の間は、なだらかにつなぐ", () => {
    expect(groundHeight(ground, { x: 50, y: 50 })).toBe(15);
    expect(groundHeight(ground, { x: 100, y: 0 })).toBe(10);
  });
  it("外側は、端の高さにする", () => {
    expect(groundHeight(ground, { x: 900, y: 900 })).toBe(30);
  });
});

describe("見方", () => {
  it("離れるほど、高さを大きく描く", () => {
    expect(heightScale(1500)).toBe(1);
    expect(heightScale(FARTHEST)).toBe(6);
  });
  it("近すぎ・遠すぎ・市の外には行かない", () => {
    const far = clampView({ x: 1e6, y: -1e6, distance: 1e9, yaw: 0 });
    expect(far).toMatchObject({ x: 14100, y: -15260, distance: FARTHEST });
    expect(clampView({ ...view, distance: 1 }).distance).toBe(NEAREST);
  });
  it("画面の真ん中の地面は、見ている所", () => {
    const at = groundUnder(view, 1.3, { x: 0.5, y: 0.5 });
    expect(at.x).toBeCloseTo(view.x, 3);
    expect(at.y).toBeCloseTo(view.y, 3);
  });
  it("画面の位置と地面の位置は、行き来できる", () => {
    const part = { x: 0.2, y: 0.7 };
    const at = groundUnder(view, 1.3, part);
    const matrix = cityMatrix(view, 0, 1.3);
    const back = project(matrix, [at.x - view.x, at.y - view.y, 0]);
    expect(back.x).toBeCloseTo(part.x, 4);
    expect(back.y).toBeCloseTo(part.y, 4);
  });
  it("つかんだ地面が、指の下に付いてくる", () => {
    const grabbed = groundUnder(view, 1, { x: 0.5, y: 0.5 });
    const to = { x: 0.7, y: 0.4 };
    const at = groundUnder(follow(view, 1, grabbed, to), 1, to);
    expect(at.x).toBeCloseTo(grabbed.x, 3);
    expect(at.y).toBeCloseTo(grabbed.y, 3);
  });
  it("移る途中の離れ方は、比で変わる", () => {
    const to = { ...view, distance: 6000, x: 6000 };
    expect(between(view, to, 0.5)).toMatchObject({ distance: 3000, x: 5500 });
  });
});

describe("tilesInView", () => {
  it("市の全体では、全部の升目が入る", () => {
    const shown = tilesInView(city.tiles, wholeCity(1), 1);
    expect(shown.length).toBe(city.tiles.length);
  });
  it("近づくと、見ている所の升目から順に少しだけ", () => {
    const shown = tilesInView(city.tiles, view, 1);
    expect(shown.length).toBeLessThan(city.tiles.length / 4);
    expect(view.x - shown[0].x).toBeGreaterThanOrEqual(0);
    expect(view.x - shown[0].x).toBeLessThan(2000);
  });
});

describe("wardSpot", () => {
  it("区の真ん中と、入りきる離れ方", () => {
    const ring = [
      [0, 0],
      [100, 0],
      [100, 50],
      [0, 50],
    ] as const;
    const spot = wardSpot([ring]);
    const middle = toMeters([50, 25]);
    expect(spot.x).toBeCloseTo(middle.x);
    expect(spot.y).toBeCloseTo(middle.y);
    expect(spot.distance).toBeGreaterThan(3106);
  });
});

describe("withoutOverlap", () => {
  it("先にある札を残し、重なる札を外す", () => {
    const label = (x: number) => ({ x, y: 0, width: 10, height: 10 });
    expect(withoutOverlap([label(0), label(5), label(20)])).toEqual([
      label(0),
      label(20),
    ]);
  });
});
