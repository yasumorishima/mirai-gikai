import { describe, expect, it } from "vitest";
import contracts from "../../../../../../data/yokohama/contracts.json";
import {
  type Contract,
  contractsOfBill,
  deadlineYears,
  describeRemaining,
  findContract,
  groupByYear,
  pickWorkKind,
  searchWorks,
  splitWorks,
  totalByKind,
  toWork,
  type Work,
  workKindOf,
  workTitle,
} from "./works-view";

const all = contracts as readonly Contract[];

const contract = (over: Partial<Contract> = {}): Contract => ({
  billId: "a",
  name: "都岡小学校建替工事",
  title: "都岡小学校を建て替える工事の契約を結ぶ",
  yen: 1_000_000_000,
  until: "2027-03-31",
  longTerm: false,
  changes: [],
  ...over,
});
const work = (over: Partial<Contract> = {}) => toWork(contract(over));

describe("contractsOfBill", () => {
  it("まとめた報告の契約を全部返す（findContract は 1 つのときだけ）", () => {
    const change = { billId: "r", yen: 1, until: null };
    const list = [
      contract({ billId: "a", changes: [change] }),
      contract({ billId: "b", changes: [change] }),
      contract({ billId: "c" }),
    ];
    expect(contractsOfBill(list, "r").map((c) => c.billId)).toEqual(["a", "b"]);
    expect(findContract(list, "r")).toBeNull();
    expect(findContract(list, "c")?.billId).toBe("c");
  });
});

describe("deadlineYears", () => {
  const at = (until: string | null) => ({ until });
  it("過ぎた年からこれからの年まで、間の空いた年も入れて数える", () => {
    expect(
      deadlineYears(
        [at("2026-12-28"), at("2028-03-31"), at(null)],
        [at("2026-06-30"), at("2026-01-15")]
      )
    ).toEqual([
      { year: 2026, ahead: 1, past: 2 },
      { year: 2027, ahead: 0, past: 0 },
      { year: 2028, ahead: 1, past: 0 },
    ]);
  });
  it("日付のあるものが無ければ空", () => {
    expect(deadlineYears([at(null)], [])).toEqual([]);
  });
});

describe("workKindOf", () => {
  it.each([
    ["都岡小学校建替工事（建築工事）", "school"],
    ["新本牧ふ頭建設工事（その44）", "port"],
    ["旧上瀬谷通信施設地区土地区画整理事業", "town"],
    ["保土ケ谷工場再整備事業", "waste"],
    ["東部方面斎場（仮称）新築工事", "welfare"],
    ["知らないもの", "other"],
  ])("%s → %s", (name, kind) => {
    expect(workKindOf(name)).toBe(kind);
  });
});

describe("workTitle", () => {
  it.each([
    ["都岡小学校を建て替える工事の契約を結ぶ", "都岡小学校を建て替える工事"],
    ["橋を直す工事の契約（26億8,400万円）", "橋を直す工事"],
    ["橋を直す工事を、約5億円で契約する", "橋を直す工事"],
    ["消防艇を1隻つくる契約を結ぶ", "消防艇を1隻つくる"],
    ["橋を直す工事（第1工区）の契約", "橋を直す工事（第1工区）"],
  ])("%s → %s", (title, expected) => {
    expect(workTitle(title)).toBe(expected);
  });

  it("いまの契約の題に、契約や額の言葉が残っていない", () => {
    const titles = all.map((c) => workTitle(c.title));
    expect(titles.filter((t) => /契約|億|万円/.test(t))).toEqual([]);
    expect(titles.filter((t) => t.length < 6)).toEqual([]);
  });
});

describe("toWork", () => {
  it("あとで変えていれば、いちばん新しい額と期限にし、決めたときの分を残す", () => {
    expect(
      work({
        changes: [
          { billId: "b", yen: 1_100_000_000, until: "2027-03-31" },
          { billId: "c", yen: 1_200_000_000, until: "2027-06-30" },
        ],
      })
    ).toMatchObject({
      yen: 1_200_000_000,
      until: "2027-06-30",
      firstYen: 1_000_000_000,
      firstUntil: "2027-03-31",
    });
  });

  it("議案の名前で種類が分からなければ、やさしい題で見る", () => {
    expect(
      work({ name: "豊岡町複合施設", title: "小学校と図書館をつくる" }).kind
    ).toBe("school");
  });

  it("変えていなければ、決めたときの分は出さない", () => {
    expect(work()).toMatchObject({ firstYen: null, firstUntil: null });
  });
});

describe("splitWorks", () => {
  it("期限の日までは「まだ」。過ぎたら、まとめてまかせる契約も過ぎたほうへ", () => {
    const works = [
      work({ billId: "old", until: "2026-01-01" }),
      work({ billId: "longOld", until: "2026-06-01", longTerm: true }),
      work({ billId: "today", until: "2026-12-25" }),
      work({ billId: "long", until: null, longTerm: true }),
    ];
    const ids = (list: readonly Work[]) => list.map((w) => w.billId);
    const { ongoing, past, longTerm } = splitWorks(works, "2026-12-25");
    expect(ids(ongoing)).toEqual(["today"]);
    expect(ids(past)).toEqual(["longOld", "old"]);
    expect(ids(longTerm)).toEqual(["long"]);
  });

  it("どの契約も、ちょうど 1 か所に出る", () => {
    const works = all.map(toWork);
    const { ongoing, past, longTerm } = splitWorks(works, "2026-12-25");
    expect(ongoing.length + past.length + longTerm.length).toBe(works.length);
  });
});

describe("groupByYear・totalByKind・pickWorkKind", () => {
  const works = [
    work({ until: "2027-01-31" }),
    work({ until: "2027-12-31", name: "橋りょう架替工事", yen: 5e9 }),
    work({ until: null }),
  ];

  it("期限の年ごとに分ける", () => {
    expect(groupByYear(works).map((g) => [g.year, g.works.length])).toEqual([
      [2027, 2],
      [null, 1],
    ]);
  });

  it("種類ごとの件数と額を、額の大きい順に", () => {
    expect(
      totalByKind(works).map(({ kind, count, yen }) => [kind, count, yen])
    ).toEqual([
      ["road", 1, 5e9],
      ["school", 2, 2e9],
    ]);
  });

  it("工事のある種類だけを受け付ける", () => {
    expect(pickWorkKind(works, "road")).toBe("road");
    expect(pickWorkKind(works, "port")).toBeUndefined();
    expect(pickWorkKind(works, undefined)).toBeUndefined();
  });
});

describe("searchWorks", () => {
  it("題か議案の名前に、言葉が全部入っている契約だけ", () => {
    const works = [
      work({ title: "岸壁を直す工事", name: "大黒ふ頭岸壁工事" }),
      work({ title: "学校を建て替える", name: "ＡＢ小学校建替工事" }),
    ];
    expect(searchWorks(works, "ab 小学校").map((w) => w.name)).toEqual([
      "ＡＢ小学校建替工事",
    ]);
    expect(searchWorks(works, "小学校 ふ頭")).toEqual([]);
    expect(searchWorks(works, "")).toEqual([]);
  });
});

describe("describeRemaining", () => {
  it.each([
    ["2026-12-25", "きょうが期限"],
    ["2026-12-28", "今月が期限"],
    ["2026-12-24", null],
    ["2027-01-31", "あと約1か月"],
    ["2027-12-24", "あと約1年"],
    ["2029-03-30", "あと約2年3か月"],
  ])("%s → %s", (until, expected) => {
    expect(describeRemaining(until, "2026-12-25")).toBe(expected);
  });
});

describe("findContract", () => {
  const list = [
    contract({ changes: [{ billId: "x", yen: 1, until: null }] }),
    contract({
      billId: "b",
      changes: [
        { billId: "x", yen: 1, until: null },
        { billId: "y", yen: 1, until: null },
      ],
    }),
  ];

  it("結ぶ議案・変える議案から探し、いくつもまとめた報告なら null", () => {
    expect(findContract(list, "a")?.billId).toBe("a");
    expect(findContract(list, "y")?.billId).toBe("b");
    expect(findContract(list, "x")).toBeNull();
    expect(findContract(list, "z")).toBeNull();
  });
});
