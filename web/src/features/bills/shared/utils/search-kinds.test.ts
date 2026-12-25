import { describe, expect, it } from "vitest";
import {
  findSearchKind,
  isOfKind,
  kindOfBill,
  SEARCH_KINDS,
} from "./search-kinds";

const bill = (name: string, bill_number = "市第1号議案") => ({
  id: "a",
  name,
  bill_number,
});

describe("kindOfBill", () => {
  it.each([
    ["横浜市市税条例の一部改正", "市第1号議案", "ordinance"],
    ["子どもの医療費について", "請願第3号", "petition"],
    ["令和8年度横浜市一般会計補正予算（第2号）", "市第2号議案", "budget"],
    ["市道路線の認定及び廃止", "市第3号議案", "road"],
    ["平和の早期実現を求める決議", "議第5号議案", "opinion"],
    ["監視カメラの取りやめを求める決議", "請願第4号", "petition"],
    ["町区域の設定", "市第4号議案", null],
  ])("%s（%s）は %s", (name, number, kind) => {
    expect(kindOfBill(bill(name, number))).toBe(kind);
  });
});

describe("isOfKind", () => {
  it("賛否が分かれたかは、種類に関係なく記録で見る", () => {
    const target = bill("横浜市市税条例の一部改正");
    expect(isOfKind(target, "split", () => true)).toBe(true);
    expect(isOfKind(target, "split", () => false)).toBe(false);
    expect(isOfKind(target, "ordinance", () => false)).toBe(true);
    expect(isOfKind(target, "budget", () => true)).toBe(false);
  });
});

describe("findSearchKind", () => {
  it("知っている種類だけを受け付ける", () => {
    expect(findSearchKind("petition")?.label).toBe("請願");
    expect(findSearchKind("x")).toBeUndefined();
    expect(findSearchKind(undefined)).toBeUndefined();
  });

  it("同じ種類を 2 回並べない", () => {
    expect(new Set(SEARCH_KINDS.map((k) => k.kind)).size).toBe(
      SEARCH_KINDS.length
    );
  });
});
