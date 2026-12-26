import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import contracts from "../../../../../../data/yokohama/contracts.json";
import { isPlaceModel } from "./place-scene";
import { findPlace, PLACES } from "./places";

const file = (name: string) =>
  join(__dirname, "../../../../../public/places", name);

describe("PLACES", () => {
  it.each(
    PLACES.map((p) => [p.id, p] as const)
  )("%s: 形と写真のファイルがあり、頂点の番号が範囲に収まる", (id) => {
    expect(existsSync(file(`${id}.jpg`))).toBe(true);
    const model: unknown = JSON.parse(readFileSync(file(`${id}.json`), "utf8"));
    if (!isPlaceModel(model)) throw new Error("形がちがう");
    for (const { v, f } of [model.around, model.place]) {
      const last = f.reduce((a, b) => Math.max(a, b), 0);
      expect(last).toBeLessThan(v.length / 3);
    }
  });

  it("どの議案も、市会で決めた契約の議案で、2 か所に重ならない", () => {
    const ids = PLACES.flatMap((p) => p.billIds);
    expect(new Set(ids).size).toBe(ids.length);
    const known = new Set(contracts.map((c) => c.billId));
    expect(ids.filter((id) => !known.has(id))).toEqual([]);
  });
});

describe("findPlace", () => {
  it("議案の場所を返し、無ければ null", () => {
    expect(findPlace(PLACES[1].billIds[2])?.id).toBe("museum");
    expect(findPlace("none")).toBeNull();
  });
});
