import { describe, expect, it } from "vitest";
import { createOrdinanceSource } from "@/features/bills/shared/utils/ordinance-source";
import {
  buildOrdinances,
  groupOrdinancesByYear,
  isAlreadyDecided,
  type OrdinanceBill,
  ordinancesWithAction,
  pickOrdinanceAction,
  searchOrdinances,
  shortOrdinanceName,
  splitOldYears,
} from "./ordinance-view";

const bill = (
  id: string,
  name: string,
  startDate: string,
  tag = "t"
): OrdinanceBill => ({
  id,
  name,
  status: "approved" as const,
  status_note: null,
  bill_number: `市第${id}号議案`,
  sessionName: "",
  startDate,
  tags: [{ id: tag }],
});

const BILLS = [
  bill("1", "横浜市公園条例の一部改正", "2024-02-01", "park"),
  bill("2", "横浜市手数料条例及び横浜市公園条例の一部改正", "2026-02-01"),
  bill("3", "横浜市港湾施設条例の一部改正", "2025-02-01"),
];

describe("isAlreadyDecided", () => {
  it("専決処分の報告を見分ける", () => {
    expect(
      isAlreadyDecided("横浜市A条例の一部改正についての専決処分報告")
    ).toBe(true);
    expect(isAlreadyDecided("横浜市A条例の一部改正")).toBe(false);
  });
});

describe("buildOrdinances", () => {
  it("2 つの条例の議案はどちらにも入れ、新しく議案になった条例を先に並べる", () => {
    const found = buildOrdinances(BILLS);
    expect(found.map((o) => [o.name, o.bills.map((b) => b.id)])).toEqual([
      ["横浜市公園条例", ["2", "1"]],
      ["横浜市手数料条例", ["2"]],
      ["横浜市港湾施設条例", ["3"]],
    ]);
    expect(found[0].tags).toEqual([{ id: "t" }, { id: "park" }]);
  });

  it("PDF から読んだ条例も入れ、テーマは名前の出ている議案で決める", () => {
    const found = buildOrdinances(
      BILLS,
      createOrdinanceSource([
        {
          billId: "3",
          changes: [
            { name: "横浜市港湾施設条例", action: "変える" },
            { name: "横浜市旧公園条例", action: "なくす" },
            { name: "横浜市駐車場条例", action: "変える" },
          ],
        },
        {
          billId: "9",
          changes: [
            {
              name: "横浜市旧公園条例",
              action: "変える",
              newName: "横浜市公園条例",
            },
          ],
        },
      ])
    );
    const park = found.find((o) => o.name === "横浜市公園条例");
    expect(
      park?.bills.map((b) => [b.id, b.action, b.named, b.together])
    ).toEqual([
      ["2", "変える", true, 2],
      ["3", "なくす", false, 3],
      ["1", "変える", true, 1],
    ]);
    // 前の名前でも探せる
    expect(park?.formerNames).toEqual(["横浜市旧公園条例"]);
    expect(
      searchOrdinances(found, "旧公園", () => "").map((o) => o.name)
    ).toEqual(["横浜市公園条例"]);
    expect(park?.tags).toEqual([{ id: "t" }, { id: "park" }]);
    expect(found.find((o) => o.name === "横浜市駐車場条例")?.tags).toEqual([
      { id: "t" },
    ]);
    // まとめた議案の題は、名前の出ている条例だけを探すのに使う
    expect(
      searchOrdinances(found, "桟橋", () => "桟橋の料金").map((o) => o.name)
    ).not.toContain("横浜市駐車場条例");
  });

  it("請願は入れない", () => {
    expect(
      buildOrdinances([
        {
          ...bill("4", "横浜市A条例の制定について", "2026-02-01"),
          bill_number: "請願第4号",
        },
      ])
    ).toEqual([]);
  });
});

describe("groupOrdinancesByYear", () => {
  it("いちばん新しい議案の年でまとめる", () => {
    expect(
      groupOrdinancesByYear(buildOrdinances(BILLS)).map((g) => [
        g.year,
        g.ordinances.length,
      ])
    ).toEqual([
      [2026, 2],
      [2025, 1],
    ]);
  });
});

describe("groupOrdinancesByYear（扱いで絞ったとき）", () => {
  it("その扱いの議案の年で分ける", () => {
    const all = buildOrdinances([
      bill("1", "横浜市A条例の制定", "2023-02-01"),
      bill("2", "横浜市A条例の一部改正", "2026-02-01"),
      bill("3", "横浜市B条例の制定", "2025-02-01"),
    ]);
    expect(
      groupOrdinancesByYear(all, pickOrdinanceAction("make")).map((g) => [
        g.year,
        g.ordinances.map((o) => o.name),
      ])
    ).toEqual([
      [2025, ["横浜市B条例"]],
      [2023, ["横浜市A条例"]],
    ]);
  });
});

describe("ordinancesWithAction", () => {
  it("その扱いの議案がある条例だけ。知らない名前では絞らない", () => {
    const all = buildOrdinances([
      ...BILLS,
      bill("4", "横浜市公園条例の廃止", "2026-06-01"),
      bill("5", "横浜市A条例の特例に関する条例の制定", "2026-06-01"),
    ]);
    const namesOf = (id: string) => {
      const action = pickOrdinanceAction(id);
      return action && ordinancesWithAction(all, action).map((o) => o.name);
    };
    expect(namesOf("end")).toEqual(["横浜市公園条例"]);
    expect(namesOf("make")).toEqual([]);
    expect(namesOf("change")).toContain("横浜市公園条例");
    expect(pickOrdinanceAction("x")).toBeUndefined();
  });
});

describe("searchOrdinances", () => {
  const all = buildOrdinances(BILLS);
  const titleOf = (id: string) => (id === "3" ? "桟橋の料金を直す" : undefined);

  it("条例の名前と議案の題名から探し、言葉はすべて入っているものだけ", () => {
    expect(searchOrdinances(all, "公園", titleOf)).toHaveLength(1);
    expect(searchOrdinances(all, "桟橋 料金", titleOf)[0].name).toBe(
      "横浜市港湾施設条例"
    );
    expect(searchOrdinances(all, "桟橋 公園", titleOf)).toEqual([]);
  });
});

describe("shortOrdinanceName", () => {
  it("頭の「横浜市」だけを省き、「横浜市会」などの名前は残す", () => {
    expect(shortOrdinanceName("横浜市公園条例")).toBe("公園条例");
    expect(shortOrdinanceName("横浜市会委員会条例")).toBe("横浜市会委員会条例");
    expect(shortOrdinanceName("横浜市立学校条例")).toBe("横浜市立学校条例");
    expect(shortOrdinanceName("横浜市営住宅条例")).toBe("横浜市営住宅条例");
  });

  it("省くと助詞から始まる名前は、そのまま残す", () => {
    for (const name of [
      "横浜市の保有する情報の公開に関する条例",
      "横浜市が設置する専用水道の水道技術管理者に関する条例",
      "横浜市におけるカジノを含む統合型リゾート施設の住民投票に関する条例",
    ]) {
      expect(shortOrdinanceName(name)).toBe(name);
    }
    expect(shortOrdinanceName("横浜市がん撲滅対策推進条例")).toBe(
      "がん撲滅対策推進条例"
    );
  });
});

describe("splitOldYears", () => {
  const year = (n: number, count: number) => ({
    year: n,
    bills: Array.from({ length: count }),
  });
  const split = (counts: number[], first = 6) => {
    const { recent, old } = splitOldYears(
      counts.map((count, i) => year(2026 - i, count)),
      first
    );
    return [recent.length, old.length];
  };

  it("初めの数に届いた年までを見せ、古い年を畳む", () => {
    expect(split([4, 3, 5, 6])).toEqual([2, 2]);
    expect(split([10, 5])).toEqual([1, 1]);
  });

  it("畳む分が 2 件までなら、畳まない", () => {
    expect(split([4, 3, 2])).toEqual([3, 0]);
    expect(split([4, 3, 2, 1])).toEqual([2, 2]);
    expect(split([1, 1])).toEqual([2, 0]);
    expect(split([])).toEqual([0, 0]);
  });
});
