import { describe, expect, it } from "vitest";
import {
  buildOrdinanceHistory,
  type OrdinanceBill,
  ordinanceNameOf,
} from "./ordinance-history";

describe("ordinanceNameOf", () => {
  it("条例を変える・作る・やめる議案から条例の名前を取り出す", () => {
    expect(ordinanceNameOf("横浜市手数料条例の一部改正")).toBe(
      "横浜市手数料条例"
    );
    expect(
      ordinanceNameOf("横浜市手数料条例の一部改正についての専決処分報告")
    ).toBe("横浜市手数料条例");
    expect(ordinanceNameOf("横浜市道路占用料条例の全部改正")).toBe(
      "横浜市道路占用料条例"
    );
    expect(
      ordinanceNameOf("横浜市鶴見資源物選別施設再整備事業審査委員会条例の制定")
    ).toBe("横浜市鶴見資源物選別施設再整備事業審査委員会条例");
    expect(ordinanceNameOf("横浜市印鑑条例の廃止")).toBe("横浜市印鑑条例");
  });

  it("特例の条例は、もとの条例として数える", () => {
    expect(
      ordinanceNameOf(
        "横浜市常勤特別職職員の給料及び手当に関する条例の特例に関する条例の制定"
      )
    ).toBe("横浜市常勤特別職職員の給料及び手当に関する条例");
  });

  it("数字の全角・半角をそろえる", () => {
    expect(
      ordinanceNameOf(
        "地方税法第314条の７第１項第４号に掲げる寄附金を受け入れる特定非営利活動法人等を定める条例の一部改正"
      )
    ).toBe(
      ordinanceNameOf(
        "地方税法第314条の7第1項第4号に掲げる寄附金を受け入れる特定非営利活動法人等を定める条例の一部改正"
      )
    );
  });

  it("2 つの条例を並べた議案は初めの条例", () => {
    expect(
      ordinanceNameOf("横浜市市税条例及び横浜市手数料条例の一部改正")
    ).toBe("横浜市市税条例");
  });

  it("条例の議案でなければ null（名前の途中に条例とあるだけのものも）", () => {
    expect(ordinanceNameOf("令和8年度横浜市一般会計補正予算（第3号）")).toBe(
      null
    );
    expect(ordinanceNameOf("地域ケアプラザの指定管理者の指定")).toBe(null);
    expect(
      ordinanceNameOf("横浜市公園条例に基づく指定管理者の指定の変更")
    ).toBe(null);
  });
});

const bill = (
  id: string,
  name: string,
  session: string,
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

describe("buildOrdinanceHistory", () => {
  it("同じ条例のほかの議案を、新しい定例会から・同じ回は番号の順に並べる", () => {
    const history = buildOrdinanceHistory(
      { id: "now", name: "横浜市公園条例の一部改正" },
      [
        bill("now", "横浜市公園条例の一部改正", "s2", "市第10号議案"),
        bill("a", "横浜市公園条例の一部改正", "s1", "市第5号議案", false),
        bill("b", "横浜市公園条例の一部改正", "s2", "市第12号議案"),
        bill("c", "横浜市公園条例の一部改正", "s2", "市第9号議案"),
        // 名前の一部が同じだけの別の条例
        bill("d", "横浜市都市公園条例の一部改正", "s2", "市第1号議案"),
        bill("e", "横浜市公園条例施行の手数料", "s2", "市第2号議案"),
      ],
      sessions
    );
    expect(history?.ordinance).toBe("横浜市公園条例");
    expect(history?.items.map((i) => i.id)).toEqual(["c", "b", "a"]);
    expect(history?.items[2]).toMatchObject({
      sessionName: "令和6年第1回定例会",
      published: false,
    });
  });

  it("条例の議案でない・ほかに無いときは null", () => {
    expect(
      buildOrdinanceHistory(
        { id: "x", name: "工事請負契約の締結" },
        [],
        sessions
      )
    ).toBeNull();
    expect(
      buildOrdinanceHistory(
        { id: "now", name: "横浜市公園条例の一部改正" },
        [bill("now", "横浜市公園条例の一部改正", "s2", "市第10号議案")],
        sessions
      )
    ).toBeNull();
  });
});
