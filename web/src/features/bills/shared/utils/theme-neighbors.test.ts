import { describe, expect, it } from "vitest";
import { pickThemeNeighbors } from "./theme-neighbors";

const ids = ["a", "b", "c", "d", "e", "f"];
const none = new Set<string>();

describe("pickThemeNeighbors", () => {
  it("近いものを、一覧の並びのまま選ぶ（同じ近さなら新しいほう）", () => {
    expect(pickThemeNeighbors(ids, "d", none)).toEqual(["b", "c", "e"]);
  });

  it("端の議案では、片側から選ぶ", () => {
    expect(pickThemeNeighbors(ids, "a", none)).toEqual(["b", "c", "d"]);
    expect(pickThemeNeighbors(ids, "f", none)).toEqual(["c", "d", "e"]);
  });

  it("ほかの欄に出ている議案は飛ばす", () => {
    expect(pickThemeNeighbors(ids, "d", new Set(["c", "e"]))).toEqual([
      "a",
      "b",
      "f",
    ]);
  });

  it("一覧に無い議案・ほかに無いときは空", () => {
    expect(pickThemeNeighbors(ids, "z", none)).toEqual([]);
    expect(pickThemeNeighbors(["a"], "a", none)).toEqual([]);
  });
});
