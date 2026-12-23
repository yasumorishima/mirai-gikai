import { describe, expect, it } from "vitest";
import { buildSessionPicks, findSessionPick } from "./session-pick";

const base = { people: 5, separate: false, voted: 2, partial: 0 };
const picks = buildSessionPicks(
  [{ label: "可決", count: 2, split: 1, bills: ["a", "b"] }],
  [
    { ...base, name: "甲", otherSide: [] },
    { ...base, name: "乙", otherSide: ["a", "b"] },
  ],
  (id, faction) => (id === "b" ? `反対した会派：${faction}、ほか3` : null)
);

describe("buildSessionPicks", () => {
  it("結果の行と、違う側の議案がある会派の行だけを作る", () => {
    expect(picks.map((p) => [p.label, p.bills])).toEqual([
      ["結果：可決", ["a", "b"]],
      ["結果と違う側：乙", ["a", "b"]],
    ]);
  });

  it("名前が隠れる議案だけ、カードの一行を差し替える", () => {
    expect(picks[1].notes).toEqual({ b: "反対した会派：乙、ほか3" });
  });
});

describe("findSessionPick", () => {
  it("住所に合うものを返し、この回に無い言葉なら null", () => {
    const find = (q: string) =>
      findSessionPick(picks, new URLSearchParams(q))?.label ?? null;
    expect(find("result=可決")).toBe("結果：可決");
    expect(find("faction=乙")).toBe("結果と違う側：乙");
    expect(find("faction=甲")).toBeNull();
    expect(find("result=可決&faction=乙")).toBe("結果：可決");
    expect(find("result=乙")).toBeNull();
    expect(find("")).toBeNull();
  });
});
