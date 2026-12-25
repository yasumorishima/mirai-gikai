import { describe, expect, it } from "vitest";
import { shorterWords } from "./shorter-words";

describe("shorterWords", () => {
  it("3 字は前の 2 字、4 字は後ろの 3 字を先に、次に 2 字ずつを試す", () => {
    expect(shorterWords("宿泊税")).toEqual([["宿泊"]]);
    expect(shorterWords("最低賃金")).toEqual([["低賃金"], ["最低", "賃金"]]);
  });

  it("漢字だけでない言葉・ほかの長さは分けない", () => {
    expect(shorterWords("ドッグラン")).toEqual([]);
    expect(shorterWords("子育て")).toEqual([]);
    expect(shorterWords("手話")).toEqual([]);
    expect(shorterWords("会計年度任用")).toEqual([]);
  });
});
