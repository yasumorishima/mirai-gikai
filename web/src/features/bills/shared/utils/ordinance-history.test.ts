import { describe, expect, it } from "vitest";
import {
  buildOrdinanceHistory,
  type OrdinanceBill,
  ordinanceActionOf,
  ordinanceNamesOf,
  ordinancesOfBill,
  rawOrdinanceNamesOf,
} from "./ordinance-history";
import {
  createOrdinanceSource,
  type OrdinanceChange,
} from "./ordinance-source";

const names = (name: string, bill_number: string | null = "市第1号議案") =>
  ordinanceNamesOf({ name, bill_number });

describe("ordinanceNamesOf", () => {
  it("条例を変える・作る・やめる議案から条例の名前を取り出す", () => {
    expect(names("横浜市手数料条例の一部改正")).toEqual(["横浜市手数料条例"]);
    expect(
      names("横浜市手数料条例の一部改正についての専決処分報告", "市報第1号")
    ).toEqual(["横浜市手数料条例"]);
    expect(names("横浜市道路占用料条例の全部改正")).toEqual([
      "横浜市道路占用料条例",
    ]);
    expect(
      names("横浜市鶴見資源物選別施設再整備事業審査委員会条例の制定")
    ).toEqual(["横浜市鶴見資源物選別施設再整備事業審査委員会条例"]);
    expect(names("横浜市印鑑条例の廃止")).toEqual(["横浜市印鑑条例"]);
    expect(names("横浜市市税条例の一部を改正する条例")).toEqual([
      "横浜市市税条例",
    ]);
  });

  it("「等の」は初めの条例だけ", () => {
    expect(names("横浜市市税条例等の一部改正")).toEqual(["横浜市市税条例"]);
  });

  it("特例の条例は、もとの条例として数える", () => {
    expect(
      names(
        "横浜市常勤特別職職員の給料及び手当に関する条例の特例に関する条例の制定"
      )
    ).toEqual(["横浜市常勤特別職職員の給料及び手当に関する条例"]);
  });

  it("「A条例及びB条例」は両方。条例の名前の中の「及び」では分けない", () => {
    expect(
      names(
        "横浜市手数料条例及び横浜市建築基準条例の一部改正についての専決処分報告",
        "市報第2号"
      )
    ).toEqual(["横浜市手数料条例", "横浜市建築基準条例"]);
    expect(
      names(
        "横浜市特定教育・保育施設及び特定地域型保育事業の運営の基準に関する条例の一部改正"
      )
    ).toEqual([
      "横浜市特定教育・保育施設及び特定地域型保育事業の運営の基準に関する条例",
    ]);
  });

  it("数字の全角・半角をそろえる（書かれたままの形は rawOrdinanceNamesOf）", () => {
    const zen =
      "地方税法第314条の７第１項第４号に掲げる寄附金を受け入れる特定非営利活動法人等を定める条例の一部改正";
    const han =
      "地方税法第314条の7第1項第4号に掲げる寄附金を受け入れる特定非営利活動法人等を定める条例の一部改正";
    expect(names(zen)).toEqual(names(han));
    expect(rawOrdinanceNamesOf(zen)[0]).toContain("７");
  });

  it("請願・陳情は入れない", () => {
    expect(
      names("横浜市手数料条例の制定について", "令和6年度請願第25号")
    ).toEqual([]);
    expect(names("横浜市手数料条例の改正について", "請願第1号")).toEqual([]);
  });

  it("条例の議案でなければ空（名前の途中に条例とあるだけのものも）", () => {
    expect(names("令和8年度横浜市一般会計補正予算（第3号）")).toEqual([]);
    expect(names("地域ケアプラザの指定管理者の指定")).toEqual([]);
    expect(names("横浜市公園条例に基づく指定管理者の指定の変更")).toEqual([]);
  });
});

const bill = (
  id: string,
  name: string,
  session: string | null,
  number: string,
  published = true
): OrdinanceBill => ({
  id,
  name,
  bill_number: number,
  status: "approved",
  status_note: null,
  council_session_id: session,
  published,
});

const sessions = [
  { id: "s1", name: "令和6年第1回定例会", start_date: "2024-02-01" },
  { id: "s2", name: "令和8年第4回定例会", start_date: "2026-10-29" },
];

const current = {
  id: "now",
  name: "横浜市公園条例の一部改正",
  bill_number: "市第10号議案",
};

describe("buildOrdinanceHistory", () => {
  it("新しい定例会から、同じ回は議案・報告・番号の順に並べる", () => {
    const history = buildOrdinanceHistory(
      current,
      [
        bill("now", "横浜市公園条例の一部改正", "s2", "市第10号議案"),
        bill("a", "横浜市公園条例の一部改正", "s1", "市第5号議案", false),
        bill("b", "横浜市公園条例の一部改正", "s2", "市第12号議案"),
        bill("c", "横浜市公園条例の一部改正", "s2", "市第9号議案"),
        bill(
          "r",
          "横浜市公園条例の一部改正についての専決処分報告",
          "s2",
          "市報第1号"
        ),
        bill("n", "横浜市公園条例の一部改正", null, "市第1号議案"),
        // 名前の一部が同じだけの別の条例
        bill("d", "横浜市都市公園条例の一部改正", "s2", "市第1号議案"),
        bill("e", "横浜市公園条例施行の手数料", "s2", "市第2号議案"),
        // 請願
        bill("p", "横浜市公園条例の一部改正について", "s2", "請願第3号"),
      ],
      sessions
    );
    expect(history?.ordinances).toEqual(["横浜市公園条例"]);
    expect(history?.items.map((i) => i.id)).toEqual(["c", "b", "r", "a", "n"]);
    expect(history?.items[3]).toMatchObject({
      sessionName: "令和6年第1回定例会",
      published: false,
    });
    expect(history?.items[4].sessionName).toBeNull();
  });

  it("2 つの条例を変える議案は、どちらかの条例の議案を並べる", () => {
    const history = buildOrdinanceHistory(
      {
        id: "now",
        name: "横浜市手数料条例及び横浜市建築基準条例の一部改正",
        bill_number: "市第1号議案",
      },
      [
        bill("a", "横浜市手数料条例の一部改正", "s1", "市第2号議案"),
        bill("b", "横浜市建築基準条例の一部改正", "s2", "市第3号議案"),
        bill("c", "横浜市市税条例の一部改正", "s2", "市第4号議案"),
      ],
      sessions
    );
    expect(history?.ordinances).toEqual([
      "横浜市手数料条例",
      "横浜市建築基準条例",
    ]);
    expect(history?.items.map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("全角・半角だけが違う書き方の議案も同じ条例として並べる", () => {
    const history = buildOrdinanceHistory(
      {
        id: "now",
        name: "地方税法第314条の７を定める条例の一部改正",
        bill_number: "市第1号議案",
      },
      [
        bill(
          "a",
          "地方税法第314条の7を定める条例の一部改正",
          "s1",
          "市第2号議案"
        ),
      ],
      sessions
    );
    expect(history?.items.map((i) => i.id)).toEqual(["a"]);
  });

  it("条例の議案でない・請願・ほかに無いときは null", () => {
    expect(
      buildOrdinanceHistory(
        { id: "x", name: "工事請負契約の締結", bill_number: "市第1号議案" },
        [],
        sessions
      )
    ).toBeNull();
    expect(
      buildOrdinanceHistory(
        { ...current, bill_number: "請願第1号" },
        [bill("a", "横浜市公園条例の一部改正", "s1", "市第5号議案")],
        sessions
      )
    ).toBeNull();
    expect(
      buildOrdinanceHistory(
        current,
        [bill("now", "横浜市公園条例の一部改正", "s2", "市第10号議案")],
        sessions
      )
    ).toBeNull();
  });
});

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

describe("ordinancesOfBill", () => {
  const bill = (name: string) => ({
    id: "1",
    name,
    bill_number: "市第1号議案",
  });
  const source = (...changes: OrdinanceChange[]) =>
    createOrdinanceSource([{ billId: "1", changes }]);

  it("名前に出ている条例を先に、PDF から読んだほかの条例を足す", () => {
    expect(
      ordinancesOfBill(
        bill("横浜市A条例等の一部改正"),
        source(
          { name: "横浜市A条例", action: "変える", newName: "横浜市新A条例" },
          { name: "横浜市B条例", action: "なくす" }
        )
      )
    ).toEqual([
      {
        name: "横浜市A条例",
        nameNow: "横浜市新A条例",
        newName: "横浜市新A条例",
        action: "変える",
        named: true,
      },
      {
        name: "横浜市B条例",
        nameNow: "横浜市B条例",
        action: "なくす",
        named: false,
      },
    ]);
  });

  it("条例を変えるためだけの条例は、変わる条例が分かっていれば出さない", () => {
    const name = "地方公務員法の一部改正に伴う関係条例の整備に関する条例の制定";
    expect(
      ordinancesOfBill(
        bill(name),
        source({ name: "横浜市B条例", action: "変える" })
      ).map((o) => o.name)
    ).toEqual(["横浜市B条例"]);
    expect(ordinancesOfBill(bill(name))[0].named).toBe(true);
  });
});

describe("buildOrdinanceHistory（PDF から読んだ条例）", () => {
  it("名前に出ていなくても、前の名前のときでも、その条例を変えた議案を並べる", () => {
    const row = (id: string, name: string): OrdinanceBill => ({
      id,
      name,
      bill_number: `市第${id}号議案`,
      status: "approved",
      status_note: null,
      council_session_id: "s",
      published: true,
    });
    const history = buildOrdinanceHistory(
      row("1", "横浜市B条例の一部改正"),
      [
        row("2", "横浜市A条例等の一部改正"),
        row("3", "横浜市C条例の制定"),
        row("4", "横浜市旧B条例の全部改正"),
      ],
      [{ id: "s", name: "第1回", start_date: "2026-01-01" }],
      createOrdinanceSource([
        { billId: "2", changes: [{ name: "横浜市B条例", action: "変える" }] },
        {
          billId: "4",
          changes: [
            {
              name: "横浜市旧B条例",
              action: "全部を作り直す",
              newName: "横浜市B条例",
            },
          ],
        },
      ])
    );
    expect(history?.items.map((i) => i.id)).toEqual(["2", "4"]);
  });
});
