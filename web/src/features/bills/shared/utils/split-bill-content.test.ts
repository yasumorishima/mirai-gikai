import { describe, expect, it } from "vitest";
import {
  dropResultSentence,
  splitBillContent,
  startPhrase,
} from "./split-bill-content";

describe("splitBillContent", () => {
  it("終わりの断り書きと、1 行だけの委員会の欄を取り分ける", () => {
    expect(
      splitBillContent(
        "# 題\n\n## 求めていること\n学童の話。\n\n## 審査を任された委員会\nこども青少年・教育委員会です。\n\n## ことばの説明\n- **学童**：…\n\n「約」の付いた金額は、丸めた数です。\n\n※ 議案本文は公開されておらず、一覧をもとにしています。\n"
      )
    ).toEqual({
      body: "# 題\n\n## 求めていること\n学童の話。\n\n## ことばの説明\n- **学童**：…\n",
      sourceNotes: [
        "「約」の付いた金額は、丸めた数です。",
        "議案本文は公開されておらず、一覧をもとにしています。",
      ],
      committee: "こども青少年・教育委員会",
    });
  });
  it("取り分けるものが無ければ、そのまま", () => {
    const text = "## 何が変わるのか\n議案のPDFの話。\n\n## 理由\n理由です。\n";
    expect(splitBillContent(text)).toEqual({
      body: text,
      sourceNotes: [],
      committee: null,
    });
  });
  it("委員会の欄にほかのことも書いてあれば残す", () => {
    const text = "## 審査を任された委員会\n市民委員会です。\n継続しました。\n";
    expect(splitBillContent(text).body).toBe(text);
    expect(splitBillContent(text).committee).toBeNull();
  });
});

describe("startPhrase", () => {
  it.each([
    ["条例を公布した日からです。", "公布された日から"],
    ["公布の日（公に知らされた日）から始まります。", "公布された日から"],
    [
      "市が規則で決める日からです。",
      "市が規則で決める日から（日付は議案に書かれていません）",
    ],
    ["教育委員会の規則で決める日から始まります。", null],
    ["多くの部分は、公布の日から始まります。", null],
    ["公布の日から始まります。ただし、一部は4月からです。", null],
    ["公布の日から始まります。\n- 一部は4月からです。", null],
    ["- 条例を公布した日からです。", null],
    ["公布の日から始まります。基準は令和元年10月1日からです。", null],
    [
      "公布の日から施行します。前の違反への罰則は、今までのままです。",
      "公布された日から",
    ],
  ])("%s", (line, phrase) => {
    expect(startPhrase(`## いつから\n${line}\n\n## 理由\nただし書き。`)).toBe(
      phrase
    );
  });
  it("欄が無ければ null", () => {
    expect(startPhrase("## 理由\n理由です。")).toBeNull();
  });
});

describe("dropResultSentence", () => {
  it("札と同じ結果の一文だけを外す", () => {
    expect(
      dropResultSentence("求める請願です。結果は不採択でした。", "不採択")
    ).toBe("求める請願です。");
    expect(
      dropResultSentence("求める請願です。市会での結果は採択でした。", "採択")
    ).toBe("求める請願です。");
  });
  it("結果が違うとき・文の途中からのときは、そのまま", () => {
    const summary = "委員会に付託され、結果は不採択でした。";
    expect(dropResultSentence(summary, "不採択")).toBe(summary);
    expect(dropResultSentence("請願です。結果は採択でした。", "不採択")).toBe(
      "請願です。結果は採択でした。"
    );
    expect(dropResultSentence(summary, null)).toBe(summary);
  });
});
