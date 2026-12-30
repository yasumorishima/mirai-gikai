import { describe, expect, it } from "vitest";
import { splitSentence } from "./split-sentence";

describe("splitSentence", () => {
  it.each([
    ["保育園の料金", ["保育園", "料金"]],
    ["給食無償化", ["給食", "無償化"]],
    ["市営住宅家賃", ["市営住宅", "家賃"]],
    ["障害者福祉", ["障害者", "福祉"]],
    ["子どもの医療費", ["子ども", "医療費"]],
    ["敬老パスの値上げ", ["敬老パス", "値上げ"]],
    ["横浜駅の再開発", ["横浜駅", "再開発"]],
    ["敬老パス廃止", ["敬老パス", "廃止"]],
    ["ひとり親の手当", ["ひとり親", "手当"]],
    ["ひきこもり支援", ["ひきこもり", "支援"]],
    ["犬の散歩", ["犬", "散歩"]],
    ["癌の検診", ["癌", "検診"]],
    ["ごみの出し方", ["ごみ"]],
    ["水道代が高い", ["水道代"]],
  ])("「%s」を探せる言葉に分ける", (query, expected) => {
    expect(splitSentence(query)).toEqual(expected);
  });

  it("1 字でも、対応表の言葉は切り出す（崖）", () => {
    expect(splitSentence("崖対策")).toContain("崖");
    expect(splitSentence("崖の工事")).toContain("崖");
  });

  it("空白で分けてあるときも、それぞれを見る", () => {
    expect(splitSentence("公園の トイレ")).toEqual(["公園", "トイレ"]);
  });

  it("3 つまでにする", () => {
    expect(splitSentence("学校と公園と道路と病院")).toEqual([
      "学校",
      "公園",
      "道路",
    ]);
  });

  it("探せる言葉が無ければ空", () => {
    expect(splitSentence("あああ")).toEqual([]);
    expect(splitSentence("")).toEqual([]);
  });
});
