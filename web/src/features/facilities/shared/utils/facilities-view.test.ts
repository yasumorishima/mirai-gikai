import { describe, expect, it } from "vitest";
import managers from "../../../../../../data/yokohama/managers.json";
import {
  changingFacilities,
  countByKind,
  describeUse,
  facilitiesInWard,
  facilitiesOn,
  facilityKindOf,
  facilityParts,
  isNextUnknown,
  type ManagerBill,
  mainKindOf,
  pickFacilityKind,
  placeLabel,
  searchFacilities,
  shortFacilityName,
} from "./facilities-view";

const row = (
  facility: string,
  manager: string,
  from: string | null,
  until: string
) => ({ facility, manager, from, until });

const bills: ManagerBill[] = [
  {
    billId: "a",
    rows: [
      row("横浜市甲公会堂", "あ社", "2022-04-01", "2027-03-31"),
      row("横浜市乙公会堂", "い社", "2022-04-01", "2027-03-31"),
      row("横浜市丙公会堂", "う社", "2017-04-01", "2022-03-31"),
      row("横浜市丁公会堂", "え社", null, "2030-03-31"),
    ],
  },
  {
    billId: "b",
    rows: [row("横浜市甲公会堂", "お社", "2025-04-01", "2027-03-31")],
  },
  {
    billId: "c",
    rows: [
      row("横浜市甲公会堂", "お社", "2027-04-01", "2032-03-31"),
      row("横浜市乙公会堂", "か社", "2027-04-01", "2032-03-31"),
    ],
  },
];

describe("facilitiesOn", () => {
  const on = (today: string) =>
    facilitiesOn(bills, today).map((f) => [
      f.name.slice(3, 4),
      f.now?.manager ?? null,
      f.next?.manager ?? null,
    ]);

  it("途中で決め直したものは、あとの議案の相手にする。過ぎたものは出さない", () => {
    expect(on("2026-12-25")).toEqual([
      ["甲", "お社", "お社"],
      ["乙", "い社", "か社"],
      ["丁", "え社", null],
    ]);
  });

  it("始まる日になったら、次の相手がいまの相手になる", () => {
    expect(on("2027-03-31")[1]).toEqual(["乙", "い社", "か社"]);
    expect(on("2027-04-01")).toContainEqual(["乙", "か社", null]);
  });

  it("相手が変わる施設だけを出す", () => {
    expect(
      changingFacilities(facilitiesOn(bills, "2026-12-25")).map((f) => f.name)
    ).toEqual(["横浜市乙公会堂"]);
  });
});

describe("まとめ方が変わる施設", () => {
  const on = (today: string) =>
    facilitiesOn(
      [
        {
          billId: "a",
          rows: [
            row("甲ホール", "あ社", "2022-04-01", "2027-03-31"),
            row("乙プラザ及び丙プラザ", "い社", "2022-04-01", "2027-03-31"),
          ],
        },
        {
          billId: "b",
          rows: [
            row(
              "甲ホール、乙プラザ及び丙プラザ",
              "う社",
              "2027-04-01",
              "2032-03-31"
            ),
          ],
        },
      ],
      today
    ).map((f) => [f.name, f.next?.manager ?? null]);

  it("いまの行に、次の相手をつなぐ", () => {
    expect(on("2026-12-25")).toEqual([
      ["甲ホール", "う社"],
      ["乙プラザ及び丙プラザ", "う社"],
    ]);
    expect(on("2027-04-01")).toEqual([
      ["甲ホール、乙プラザ及び丙プラザ", null],
    ]);
  });

  it("かっこの中の「及び」では分けない", () => {
    expect(
      facilityParts(
        "甲公園（プール及び子供用プールに限る。）、乙公園及び丙公園"
      )
    ).toEqual(["甲公園（プール及び子供用プールに限る。）", "乙公園", "丙公園"]);
  });
});

describe("isNextUnknown", () => {
  it("もうすぐ終わるのに次が無いときだけ", () => {
    const [ko, , tei] = facilitiesOn(bills, "2026-12-25");
    expect(isNextUnknown(ko, "2026-12-25")).toBe(false);
    expect(isNextUnknown(tei, "2026-12-25")).toBe(false);
    expect(isNextUnknown(tei, "2030-01-15")).toBe(true);
  });
});

describe("mainKindOf", () => {
  it("いちばん多い種類にする", () => {
    expect(mainKindOf(["甲ラポール", "乙荘", "丙荘"])).toBe("senior");
    expect(mainKindOf([])).toBeNull();
  });
});

describe("facilityKindOf", () => {
  it.each([
    ["横浜市都田地域ケアプラザ及び横浜市都田地区センター", "care"],
    ["横浜市六ツ川スポーツ会館", "community"],
    ["横浜市港南プール、横浜市保土ケ谷プール及び横浜市金沢プール", "sports"],
    ["平安公園（プール及び子供用プールに限る。）", "park"],
    ["横浜市青少年育成センター", "youth"],
    ["横浜市市庁舎駐車場", "parking"],
    ["横浜市寿生活館", "welfare"],
    ["横浜市立脳卒中・神経脊椎センター介護老人保健施設", "welfare"],
    ["横浜市福寿荘", "senior"],
    ["横浜市麦田清風荘", "senior"],
    ["横浜市新橋ホーム", "senior"],
    ["障害者研修保養センター横浜あゆみ荘", "welfare"],
    ["横浜美術館", "culture"],
    ["メモリアルグリーン", "rest"],
  ])("%s は %s", (name, kind) => {
    expect(facilityKindOf(name)).toBe(kind);
  });

  it("知らない種類は受け付けない", () => {
    expect(pickFacilityKind("park")).toBe("park");
    expect(pickFacilityKind("x")).toBeUndefined();
  });
});

describe("searchFacilities", () => {
  const all = facilitiesOn(bills, "2026-12-25");
  const names = (q: string) => searchFacilities(all, q).map((f) => f.name);

  it("施設の名前でも、いま・次の相手の名前でも見つかる", () => {
    expect(names("甲")).toEqual(["横浜市甲公会堂"]);
    expect(names("か社")).toEqual(["横浜市乙公会堂"]);
    expect(names("公会堂　え社")).toEqual(["横浜市丁公会堂"]);
    expect(names("  ")).toEqual([]);
  });
});

describe("shortFacilityName", () => {
  it("横浜市を除いても、名前が壊れない", () => {
    expect(
      shortFacilityName("横浜市栄公会堂及び横浜市栄スポーツセンター")
    ).toBe("栄公会堂及び栄スポーツセンター");
    expect(shortFacilityName("横浜市民ギャラリー")).toBe("横浜市民ギャラリー");
    expect(shortFacilityName("横浜市立野毛山動物園")).toBe(
      "横浜市立野毛山動物園"
    );
    expect(shortFacilityName("横浜市立場地区センター")).toBe(
      "立場地区センター"
    );
    expect(shortFacilityName("横浜市市庁舎駐車場")).toBe("市庁舎駐車場");
  });
});

describe("managers.json", () => {
  const all = facilitiesOn(managers, "2026-12-25");

  it("種類の数を足すと、全部の数になる", () => {
    const sum = countByKind(all).reduce((n, k) => n + k.count, 0);
    expect(sum).toBe(all.length);
    expect(all.length).toBeGreaterThan(500);
  });

  it("期間の始まりと終わりが、逆になっていない", () => {
    for (const { rows } of managers) {
      for (const { from, until } of rows) {
        expect(from === null || from < until).toBe(true);
      }
    }
  });
});

describe("区の名前で探す", () => {
  it("「南区」で「港南区」の施設を出さない。ほかの言葉と合わせられる", () => {
    const at = (name: string, ward: string) => ({
      name,
      wards: [ward],
      kind: "sports" as const,
      now: null,
      next: null,
    });
    const all = [
      at("港南区プール", "港南区"),
      at("甲プール", "南区"),
      at("乙公園", "南区"),
    ];
    const names = (q: string) => searchFacilities(all, q).map((f) => f.name);
    expect(names("南区")).toEqual(["甲プール", "乙公園"]);
    expect(names("南区 プール")).toEqual(["甲プール"]);
  });
});

describe("区と数字", () => {
  const place = (name: string, ...wards: string[]) => ({ name, wards });

  it("その区にある施設だけにする。いくつもの区にまたがるものも入れる", () => {
    const all = [
      place("甲", "南区"),
      place("乙", "港南区"),
      place("丙", "南区", "中区"),
      place("丁"),
    ];
    expect(facilitiesInWard(all, "南区").map((f) => f.name)).toEqual([
      "甲",
      "丙",
    ]);
  });

  it("場所は、名前に入っている区を除き、多ければ数にする", () => {
    expect(placeLabel("横浜市戸塚区民文化センター", ["戸塚区"])).toBe("");
    expect(placeLabel("元町公園", ["中区", "南区"])).toBe("中区・南区");
    expect(placeLabel("駐車場", ["中区", "南区", "西区", "緑区"])).toBe(
      "4つの区"
    );
    expect(placeLabel("物流等関連施設", [])).toBe("");
    expect(placeLabel("元町公園", ["中区"], "中区")).toBe("");
    expect(placeLabel("元町公園", ["中区", "南区"], "中区")).toBe("中区・南区");
  });

  it("使った人の数と管理費は、ある方だけを出す", () => {
    const yen = (n: number) => `${n}円`;
    expect(describeUse({ users: 12345, costK: 6 }, yen)).toEqual([
      "使った人は年に12,345人",
      "市が払った管理費などは6000円",
    ]);
    expect(describeUse({ users: null, costK: 6 }, yen)).toHaveLength(1);
    expect(describeUse({ users: null, costK: null }, yen)).toEqual([]);
  });
});
