import { describe, expect, it } from "vitest";
import { getBillKind } from "./bill-kind";

const kind = (name: string, bill_number: string | null = "市第1号議案") =>
  getBillKind({ name, bill_number });

describe("getBillKind", () => {
  it.each([
    ["令和6年度横浜市一般会計予算", "budget"],
    ["令和5年度横浜市病院事業会計補正予算（第１号）", "budget"],
    ["菅田の丘小学校建替工事（建築工事）請負契約の締結", "contract"],
    ["本牧市民プール再整備事業契約の変更", "contract"],
    ["斎場の指定管理者の指定", "manager"],
    ["市営住宅明渡し等についての訴えの提起", "dispute"],
    ["水道管漏水事故についての損害賠償額の決定", "dispute"],
    ["横浜市監査委員の選任", "personnel"],
    ["神奈川県公安委員会委員の推薦", "personnel"],
    ["北寺尾第501号線等市道路線の認定及び廃止", "road"],
    ["港北区民文化センター（仮称）用建物の取得", "property"],
    ["西区みなとみらい一丁目所在市有土地の減額貸付け", "property"],
    ["令和7年度横浜市繰越明許費繰越計算書報告", "budget"],
    ["金沢区福浦一丁目所在市有土地及び建物の処分", "property"],
    ["新型コロナウイルス感染症の拡大抑制に向けた意見書の提出", "opinion"],
  ] as const)("「%s」は %s", (name, expected) => {
    expect(kind(name)).toBe(expected);
  });

  it("決算は番号か名前で分かる", () => {
    expect(kind("平成30年度横浜市一般会計歳入歳出決算", "決算市第1号")).toBe(
      "settlement"
    );
    expect(
      kind("令和7年度横浜市病院事業決算報告書その他財務諸表", "決算病第1号")
    ).toBe("settlement");
  });

  it("請願・陳情は番号で分かる（名前に種類が出ない）", () => {
    expect(kind("政務活動費の適正使用について", "令和6年度請願第24号")).toBe(
      "petition"
    );
  });

  it("専決処分報告は、何を決めたかで分ける", () => {
    expect(kind("訴えの提起についての専決処分報告", "市報第1号")).toBe(
      "dispute"
    );
    expect(
      kind("横浜市建築基準条例の一部改正についての専決処分報告", "市報第2号")
    ).toBeNull();
  });

  it("条例と、計画の策定などのその他は null（テーマの絵にする）", () => {
    expect(kind("横浜市救急医療センター条例の一部改正")).toBeNull();
    expect(kind("第５期横浜市地域福祉保健計画の策定")).toBeNull();
    expect(kind("中区における町区域の変更")).toBeNull();
  });

  it("ほかの意味で同じ字が出る名前を、取り違えない", () => {
    expect(kind("令和7年度 横浜市水道事業の利益の処分")).toBe("settlement");
    expect(kind("横浜市道路占用料条例の一部改正")).toBeNull();
    expect(
      kind(
        "首都高速道路株式会社が高速道路事業の許可事項を変更することについての同意"
      )
    ).toBeNull();
    expect(kind("横浜市土地区画整理事業施行条例の一部改正")).toBeNull();
  });

  it("県道の路線の認定への意見も道路の認定", () => {
    expect(kind("県道の路線の認定及び廃止に関する意見提出")).toBe("road");
  });

  it("番号が無くても名前で分ける", () => {
    expect(kind("斎場の指定管理者の指定", null)).toBe("manager");
  });
});
