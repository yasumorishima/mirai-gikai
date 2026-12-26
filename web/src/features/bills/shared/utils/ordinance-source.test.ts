import { describe, expect, it } from "vitest";
import { createOrdinanceSource } from "./ordinance-source";

const source = createOrdinanceSource([
  {
    billId: "1",
    changes: [{ name: "旧条例", action: "変える", newName: "中条例" }],
  },
  {
    billId: "2",
    changes: [
      { name: "中条例", action: "全部を作り直す", newName: "新条例" },
      { name: "別条例", action: "変える" },
    ],
  },
]);

describe("createOrdinanceSource", () => {
  it("名前の移り変わりをたどる", () => {
    expect(
      ["旧条例", "中条例", "新条例", "別条例"].map(source.nameNow)
    ).toEqual(["新条例", "新条例", "新条例", "別条例"]);
    expect(source.formerNames("新条例")).toEqual(["中条例", "旧条例"]);
    expect(source.formerNames("別条例")).toEqual([]);
  });

  it("前の名前のときの議案も、同じ条例の議案として返す", () => {
    expect(source.billIdsChanging(["新条例"])).toEqual(["1", "2"]);
    expect(source.billIdsChanging(["別条例"])).toEqual(["2"]);
    expect(source.changesOf("3")).toEqual([]);
  });

  it("元の名前に戻しても止まる", () => {
    const loop = createOrdinanceSource([
      {
        billId: "1",
        changes: [{ name: "A条例", action: "変える", newName: "B条例" }],
      },
      {
        billId: "2",
        changes: [{ name: "B条例", action: "変える", newName: "A条例" }],
      },
    ]);
    expect(loop.nameNow("A条例")).toBe("A条例");
  });
});
