// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { glossaryEntryOf } from "./glossary-entry";

const entry = (html: string) => {
  const li = document.createElement("li");
  li.innerHTML = html;
  return glossaryEntryOf(li);
};

describe("glossaryEntryOf", () => {
  it("言葉と説明に分け、ふりがなと「本文へ戻る」を除く", () => {
    expect(
      entry(
        '<strong><ruby>付託<rt>ふたく</rt></ruby>（ふたく）</strong>：議案を<wbr>預けることです。例：予算 <a data-read-aloud-skip="">本文へ戻る</a>'
      )
    ).toEqual({
      term: "付託（ふたく）",
      text: "議案を預けることです。例：予算",
    });
  });

  it("「：」の無い項目は null", () => {
    expect(entry("出典の一文")).toBeNull();
  });
});
