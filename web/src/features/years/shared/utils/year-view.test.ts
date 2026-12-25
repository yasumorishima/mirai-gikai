import { describe, expect, it } from "vitest";
import {
  describeGroups,
  describePetitionResults,
  groupYearBills,
  petitionsOf,
  pickYear,
  type YearBill,
  yearGroupOf,
} from "./year-view";

const bill = (
  id: string,
  name: string,
  bill_number = "市第1号議案",
  council_session_id = "s1"
): YearBill => ({ id, name, bill_number, council_session_id, tags: [] });

describe("yearGroupOf", () => {
  it.each([
    ["横浜市防犯のまちづくり推進条例の制定", "newRule"],
    ["横浜市旅費条例の全部改正", "remadeRule"],
    ["横浜市福祉授産所条例の廃止", "endedRule"],
    ["教育予算の拡充等に関する意見書の提出", "opinion"],
    ["ガザ地区における平和の早期実現を求める決議", "resolution"],
    ["横浜市市税条例の一部改正", null],
    ["法律の施行に伴う関係条例の整備に関する条例の制定", null],
    ["柏尾第613号線等市道路線の認定及び廃止", null],
  ])("%s", (name, expected) => {
    expect(yearGroupOf({ name, bill_number: "市第1号議案" })).toBe(expected);
  });

  it("請願は、名前に意見書や決議とあっても入れない", () => {
    expect(
      yearGroupOf({
        name: "教育予算の拡充等を求める意見書の提出方について",
        bill_number: "請願第10号",
      })
    ).toBeNull();
    expect(
      yearGroupOf({
        name: "監視カメラ設置の取りやめを求める決議",
        bill_number: "請願第4号",
      })
    ).toBeNull();
  });
});

describe("groupYearBills", () => {
  it("定例会の古い順、同じ回では番号を数として並べる", () => {
    const groups = groupYearBills(
      [
        bill("c", "あ条例の制定", "市第3号議案", "s2"),
        bill("b", "い条例の制定", "市第10号議案", "s1"),
        bill("a", "う条例の制定", "市第9号議案", "s1"),
        bill("x", "え条例の一部改正"),
      ],
      ["s1", "s2"]
    );
    expect(groups.newRule).toEqual(["a", "b", "c"]);
    expect(groups.opinion).toEqual([]);
  });
});

describe("petitionsOf", () => {
  it("請願だけを残す", () => {
    expect(
      petitionsOf([
        bill("a", "あ条例の制定"),
        bill("b", "い", "請願第1号"),
        bill("c", "う", "市報第1号"),
      ]).map((b) => b.id)
    ).toEqual(["b"]);
  });
});

describe("describePetitionResults", () => {
  it("結果の無いものも数え、足すと請願の数になる", () => {
    expect(
      describePetitionResults(
        ["a", "b", "c", "d"],
        [
          { label: "継続審査", bills: ["b"] },
          { label: "不採択", bills: ["a", "x"] },
          { label: "採択", bills: ["b"] },
          { label: "取り下げ", bills: ["c"] },
        ]
      )
    ).toBe("採択1件・不採択1件・取り下げ1件・まだ決まっていない1件");
  });
});

describe("pickYear", () => {
  it("議案のある年だけを受け付け、無ければいちばん新しい年", () => {
    expect(pickYear([2026, 2025], "2025")).toBe(2025);
    expect(pickYear([2026, 2025], "2018")).toBe(2026);
    expect(pickYear([2026, 2025], undefined)).toBe(2026);
    expect(pickYear([], "2026")).toBeUndefined();
  });
});

describe("describeGroups", () => {
  it("0 件の分け方は書かず、可決でないものがあれば添える", () => {
    const ok = { note: null };
    expect(
      describeGroups([
        { label: "つくる", items: [ok, { note: "否決" }] },
        { label: "作り直す", items: [] },
        { label: "なくす", items: [ok] },
      ])
    ).toBe("つくる2件（うち否決1件）・なくす1件");
    expect(describeGroups([{ label: "意見書", items: [ok] }])).toBe(
      "意見書1件"
    );
  });
});
