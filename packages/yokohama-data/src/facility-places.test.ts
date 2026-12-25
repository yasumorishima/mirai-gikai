import { describe, expect, it } from "vitest";
import managers from "../../../data/yokohama/managers.json";
import {
  buildPlaces,
  type CityBuilding,
  type CityLists,
  placeFacility,
} from "./facility-places";
import { readCityLists } from "./managers";

const building = (
  name: string,
  ward: string,
  rest: Partial<CityBuilding> = {}
): CityBuilding => ({
  name,
  ward,
  usersOf: "総利用者数",
  users: 100,
  costK: 10,
  direct: false,
  ...rest,
});

const lists: CityLists = {
  wards: ["南区", "中区", "港南区", "旭区"],
  parks: { 今井公園: ["旭区"] },
  buildings: [
    building("甲地区センター", "中区"),
    building("乙会館", "旭区", { users: 5, costK: 7 }),
    building("旭区民文化センター サンハート", "旭区"),
    building("今井公園 屋外プール", "旭区", { users: 30, costK: 3 }),
    building("丙斎場", "南区", { usersOf: "火葬実績(件数)", users: 900 }),
  ],
};

describe("placeFacility", () => {
  it("市の建物の表の、同じ名前の行から読む", () => {
    expect(placeFacility("横浜市甲地区センター", lists)).toEqual({
      wards: ["中区"],
      users: 100,
      costK: 10,
    });
  });

  it("まとめてまかせる施設は、区を並べ、数を足す", () => {
    expect(
      placeFacility("横浜市甲地区センター及び横浜市乙会館", lists)
    ).toEqual({ wards: ["中区", "旭区"], users: 105, costK: 17 });
  });

  it("一部しか表に無い・同じ数が並ぶときは、数を足さない", () => {
    expect(placeFacility("横浜市甲地区センター及び今井公園", lists)).toEqual({
      wards: ["中区", "旭区"],
      users: null,
      costK: null,
    });
    expect(
      placeFacility("甲地区センター及び旭区民文化センター", lists)
    ).toMatchObject({ users: null, costK: null });
  });

  it("「プールに限る」は、公園の中のプールの行だけを読む", () => {
    expect(
      placeFacility("今井公園（プール及び子供用プールに限る。）", lists)
    ).toEqual({ wards: ["旭区"], users: 30, costK: 3 });
    expect(placeFacility("今井公園（分区園に限る。）", lists)).toEqual({
      wards: ["旭区"],
      users: null,
      costK: null,
    });
  });

  it("人の数ではないものは、利用者数にしない", () => {
    expect(placeFacility("横浜市丙斎場", lists)).toMatchObject({
      users: null,
      costK: 10,
    });
  });

  it("市が運営していた年・休館の年・福祉の施設は、管理費を出さない", () => {
    const cost = (rest: Partial<CityBuilding>) =>
      placeFacility("丁会館", {
        ...lists,
        buildings: [building("丁会館", "中区", rest)],
      })?.costK;
    expect(cost({})).toBe(10);
    expect(cost({ direct: true })).toBeNull();
    expect(cost({ users: 0 })).toBeNull();
    expect(cost({ usersOf: "総通所者数" })).toBeNull();
  });

  it("名前の中の区を読む。「港南区」を「南区」としない", () => {
    expect(
      placeFacility("港南区及び中区内に存する市営住宅", lists)?.wards
    ).toEqual(["中区", "港南区"]);
  });

  it("分からない施設は知らせる", () => {
    expect(buildPlaces(["横浜市丁会館"], lists)).toEqual({
      places: {},
      notes: ["区が分かりません: 横浜市丁会館"],
    });
  });
});

describe("いまの施設", () => {
  it("全部の施設に、市にある区（か市外）が付いている", async () => {
    const city = await readCityLists();
    const { places, notes } = buildPlaces(
      managers.flatMap((b) => b.rows.map((row) => row.facility)),
      city
    );
    expect(notes).toEqual([]);
    const known = new Set([...city.wards, "市外"]);
    expect(
      Object.values(places)
        .flatMap((p) => p.wards)
        .filter((w) => !known.has(w))
    ).toEqual([]);
    expect(
      Object.entries(places)
        .filter(([, p]) => p.wards.length === 0)
        .map(([name]) => name)
    ).toEqual(["港湾厚生関連施設", "物流等関連施設"]);
  });
});
