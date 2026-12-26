import { describe, expect, it } from "vitest";
import {
  buildOrdinances,
  groupOrdinancesByYear,
  isAlreadyDecided,
  type OrdinanceBill,
  ordinanceActionOf,
  searchOrdinances,
  shortOrdinanceName,
} from "./ordinance-view";

const bill = (
  id: string,
  name: string,
  startDate: string,
  tag = "t"
): OrdinanceBill => ({
  id,
  name,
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

describe("ordinanceActionOf", () => {
  it("議案の名前から、条例をどうするかを決める", () => {
    expect(ordinanceActionOf("横浜市A条例の制定")).toBe("つくる");
    expect(ordinanceActionOf("横浜市A条例の特例に関する条例の制定")).toBe(
      "特例をつくる"
    );
    expect(ordinanceActionOf("横浜市A条例の全部改正")).toBe("全部を作り直す");
    expect(ordinanceActionOf("横浜市A条例の廃止")).toBe("なくす");
    expect(ordinanceActionOf("横浜市A条例等の一部改正")).toBe("変える");
    expect(ordinanceActionOf("横浜市会委員会条例の一部を改正する条例")).toBe(
      "変える"
    );
  });
});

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
