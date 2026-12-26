import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  type Contract,
  toWork,
} from "@/features/works/shared/utils/works-view";
import billWards from "../../../../../../data/yokohama/bill-wards.json";
import contracts from "../../../../../../data/yokohama/contracts.json";
import { isPlaceModel } from "./place-scene";
import { smallPicture, timingOf } from "./place-timing";
import { findPlace, firstDistance, groupPlaces, PLACES } from "./places";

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

  it("札を立てる高さが、形のいちばん高い所と合う", () => {
    for (const { id, peak } of PLACES) {
      const { place } = JSON.parse(readFileSync(file(`${id}.json`), "utf8"));
      const top = Math.max(
        ...place.v.filter((_: number, i: number) => i % 3 === 2)
      );
      expect(Math.abs(peak[2] - top / 10), id).toBeLessThanOrEqual(1);
    }
  });

  it("高い建物は、離れた所から見始める", () => {
    const base = { ...PLACES[0], distance: undefined };
    expect(firstDistance({ ...base, peak: [0, 0, 100] })).toBe(430);
    expect(firstDistance({ ...base, peak: [0, 0, 20] })).toBe(320);
    expect(firstDistance({ ...base, distance: 500 })).toBe(500);
  });

  it("一覧に出す小さい絵がある", () => {
    // 期限の前と後の、どちらの日に見ても絵があるように
    const works = (contracts as readonly Contract[]).map(toWork);
    const missing = PLACES.flatMap((place) =>
      ["2019-01-01", "2999-01-01"].map((day) =>
        smallPicture(place.id, timingOf(place, works, day).timing)
      )
    ).filter((path) => !existsSync(file(path.replace("/places/", ""))));
    expect(missing).toEqual([]);
  });

  it("contracts.json に無い契約の議案がある場所には、その契約の期限を書いてある", () => {
    const known = new Set(
      (contracts as readonly Contract[]).flatMap((c) => [
        c.billId,
        ...c.changes.map((ch) => ch.billId),
      ])
    );
    const missing = PLACES.filter(
      ({ billIds, older }) => !older && billIds.some((id) => !known.has(id))
    );
    expect(missing.map((p) => p.id)).toEqual([]);
  });

  it("どの議案も、その区の議案で、2 か所に重ならない", () => {
    const ids = PLACES.flatMap((p) => p.billIds);
    expect(new Set(ids).size).toBe(ids.length);
    const wards = billWards as Record<string, readonly string[]>;
    for (const { billIds, ward } of PLACES) {
      for (const id of billIds) expect(wards[id]).toContain(ward);
    }
  });
});

describe("輪", () => {
  it("建物を決められない所だけ、同じ形の輪で示す", () => {
    const corners = (id: string) => {
      const model = JSON.parse(readFileSync(file(`${id}.json`), "utf8"));
      return model.place.v.length / 3;
    };
    // 輪は 48 に分けた 4 つの角と、札の柱の 8 つの角
    const rings = PLACES.filter((p) => corners(p.id) === 48 * 4 + 8);
    const spots = PLACES.filter((p) => p.shape === "spot");
    expect(rings.map((p) => p.id)).toEqual(spots.map((p) => p.id));
  });
});

describe("groupPlaces", () => {
  it("種類ごとに分け、中は区の順。1 か所も落とさない", () => {
    const wards = ["中区", "西区"];
    const [civic] = groupPlaces(
      PLACES.filter((p) => ["museum", "marine"].includes(p.id)),
      wards
    );
    expect(civic.places.map((p) => p.id)).toEqual(["marine", "museum"]);
    const all = groupPlaces(PLACES, wards).flatMap((g) => g.places);
    expect(all).toHaveLength(PLACES.length);
  });
});

describe("findPlace", () => {
  it("議案の場所を返し、無ければ null", () => {
    expect(findPlace(PLACES[1].billIds[2])?.id).toBe("museum");
    expect(findPlace("none")).toBeNull();
  });
});
