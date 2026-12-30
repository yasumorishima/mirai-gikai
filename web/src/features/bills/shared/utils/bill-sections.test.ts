import { describe, expect, it } from "vitest";
import {
  contentsGist,
  dropShownResult,
  listBillSections,
} from "./bill-sections";

describe("listBillSections", () => {
  it("見出しを順に取り出し、終わりのかっこ書きを外す", () => {
    expect(
      listBillSections(
        "# 題\n\n## 何が変わるのか\n文\n\n### 小見出し\n\n## 理由（議案に書かれている範囲）\n文\n"
      )
    ).toEqual([
      { id: "section-1", label: "何が変わるのか" },
      { id: "section-2", label: "理由" },
    ]);
  });

  it("短くすると同じ言葉になる見出しは、元のまま出す", () => {
    expect(
      listBillSections(
        "## 歳入（全体）\n文\n\n## 歳入（款ごと）\n文\n\n## 理由（範囲）\n文"
      ).map((s) => s.label)
    ).toEqual(["歳入（全体）", "歳入（款ごと）", "理由"]);
  });

  it("見出しが無ければ空", () => {
    expect(listBillSections("文だけ")).toEqual([]);
  });
});

describe("dropShownResult", () => {
  const body = "## ことばの説明\n- **省令**：国の決まり。";

  it("上に出している結果と同じなら外す", () => {
    expect(dropShownResult(`${body}\n\n結果：可決\n`, "approved", null)).toBe(
      `${body}\n`
    );
    expect(
      dropShownResult(`${body}\n\n結果：不採択\n`, "rejected", "不採択")
    ).toBe(`${body}\n`);
    expect(
      dropShownResult(
        `${body}\n\n結果：異議のない旨答申\n`,
        "approved",
        "異議なしと答申"
      )
    ).toBe(`${body}\n`);
  });

  it("上に出ていないことが書いてあれば残す", () => {
    const md = `${body}\n\n結果：附帯意見を付し可決\n`;
    expect(dropShownResult(md, "approved", null)).toBe(md);
    // 進み具合の備考に同じ原文が出ているときは外す
    expect(dropShownResult(md, "approved", null, "附帯意見を付し可決")).toBe(
      `${body}\n`
    );
  });

  it("結果の行が無い・まだ決まっていないなら、そのまま", () => {
    expect(dropShownResult(body, "approved", null)).toBe(body);
    const md = `${body}\n\n結果：可決\n`;
    expect(dropShownResult(md, "in_committee", null)).toBe(md);
  });
});

describe("contentsGist", () => {
  const body = [
    { id: "section-1", label: "どんな議案か" },
    { id: "section-2", label: "理由" },
  ];
  const votes = { id: "bill-votes", label: "会派の賛否" };
  const sources = { id: "bill-sources", label: "もとの資料" };

  it("本文より下の欄を 2 つまで挙げ、全部の数を添える", () => {
    expect(contentsGist([...body, votes, sources])).toBe(
      "会派の賛否、もとの資料など4つ"
    );
  });

  it("下の欄が無ければ本文の見出しを挙げ、2 つなら数を添えない", () => {
    expect(contentsGist(body)).toBe("どんな議案か、理由");
  });
});
