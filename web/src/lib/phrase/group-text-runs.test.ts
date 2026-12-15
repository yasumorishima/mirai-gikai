import { describe, expect, it } from "vitest";
import { groupTextRuns } from "./group-text-runs";

describe("groupTextRuns", () => {
  it("隣り合う文字と数を 1 つの文につなぐ", () => {
    expect(groupTextRuns(["みらい議会", "（以下", 1, "）"])).toEqual([
      { kind: "text", text: "みらい議会（以下1）" },
    ]);
  });

  it("文字でない部品の前後で分ける", () => {
    const link = { type: "a" };
    expect(groupTextRuns(["運営者へ、", link, "からご連絡ください。"])).toEqual(
      [
        { kind: "text", text: "運営者へ、" },
        { kind: "node", node: link },
        { kind: "text", text: "からご連絡ください。" },
      ]
    );
  });

  it("null・真偽値・空の文字は捨てる", () => {
    expect(
      groupTextRuns([null, "あ", false, undefined, "い", true, ""])
    ).toEqual([{ kind: "text", text: "あい" }]);
    expect(groupTextRuns(["", null])).toEqual([]);
  });

  it("0 は文字として残す", () => {
    expect(groupTextRuns(["第", 0, "条"])).toEqual([
      { kind: "text", text: "第0条" },
    ]);
  });

  it("部品が続くときや、先頭・末尾が部品のときはそのまま並べる", () => {
    const a = { type: "span" };
    const b = { type: "a" };
    expect(groupTextRuns([a, b, "本文", b])).toEqual([
      { kind: "node", node: a },
      { kind: "node", node: b },
      { kind: "text", text: "本文" },
      { kind: "node", node: b },
    ]);
  });
});
