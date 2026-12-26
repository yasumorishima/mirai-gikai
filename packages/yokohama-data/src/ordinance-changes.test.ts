import { describe, expect, it } from "vitest";
import {
  buildOrdinanceChanges,
  ordinanceBills,
  readChanges,
} from "./ordinance-changes";
import type { ScrapedSession } from "./types";

const HEAD = [
  "市第 13 号",
  "市第 13 号議案",
  "　横浜市Ａ条例等の一部改正",
  "　横浜市Ａ条例等の一部を改正する条例を次のように定める。",
  "　令和３年２月５日提出",
  "　横浜市長 山 田 花 子",
  "横浜市条例（番号）",
  "　横浜市Ａ条例等の一部を改正する条例",
];

describe("readChanges", () => {
  it("見出しと条の番号を除いて、変える条例の名前を読む（行の途中で切れていても）", () => {
    expect(
      readChanges([
        ...HEAD,
        "　（横浜市Ａ条例の一部改正）",
        "第１条　横浜市Ａ条例（昭和 25 年８月横浜市条例第 34 号）の一部",
        "を次のように改正する。",
        "　第３条中「横浜市Ｃ条例（平成２年３月横浜市条例第１号）の一部を」を削る。",
        "　（横浜市Ｂの設備及び運営の基準に関する条例の一部改正）",
        "12",
        "市第 13 号",
        "第２条　横浜市Ｂの設備及び運営の基準に関する条",
        "例（",
        "平成 24 年 12 月横浜市条例第 60 号）の一部を次のように改正する。",
      ])
    ).toEqual([
      { name: "横浜市A条例", action: "変える" },
      { name: "横浜市Bの設備及び運営の基準に関する条例", action: "変える" },
    ]);
  });

  it("題のすぐ次に名前が来ても、題を名前に入れない", () => {
    expect(
      readChanges([
        ...HEAD.slice(0, 7),
        "　横浜市病院事業の設置等に関する条例の一部を改正する",
        "　条例",
        "　横浜市病院事業の設置等に関する条例（昭和 41 年 12 月横浜市条例",
        "第 60 号）の一部を次のように改正する。",
      ])
    ).toEqual([
      { name: "横浜市病院事業の設置等に関する条例", action: "変える" },
    ]);
  });

  it("全部を作り直す・なくすを見分け、新しい名前の題は入れない", () => {
    expect(
      readChanges([
        "横浜市条例（番号）",
        "　横浜市中央卸売市場条例",
        "　横浜市中央卸売市場業務条例（昭和 46 年 11 月横浜市条例第 60 号）",
        "の全部を改正する。",
        "　附　則",
        "２　横浜市Ｄ条例（平成 13 年３月横浜市条例第５号）は、廃止する。",
      ])
    ).toEqual([
      {
        name: "横浜市中央卸売市場業務条例",
        action: "全部を作り直す",
        newName: "横浜市中央卸売市場条例",
      },
      { name: "横浜市D条例", action: "なくす" },
    ]);
  });

  it("「次に掲げる条例」に続く番号つきの条例を読む", () => {
    expect(
      readChanges([
        "第14条　次に掲げる条例の規定中「第４項」を「第５項」に改める。",
        "⑴　横浜市Ｅ条例（昭和 31 年 10 月横浜市条例第 44 号）第１条",
        "⑵　横浜市Ｆ条例（昭和 25 年３月横浜市条例第９号）第１条",
        "　（横浜市Ｇ条例の一部改正）",
        "第15条　横浜市Ｇ条例（平成 18 年３月横浜市条例第 17 号）の一部を次のように改正する。",
      ]).map((c) => c.name)
    ).toEqual(["横浜市G条例", "横浜市E条例", "横浜市F条例"]);
  });

  it("名前も変えるときは、新しい名前も読む", () => {
    expect(
      readChanges([
        "第１条　横浜市Ａ条例（平成 26 年２月横浜市条例第５号）の一部を次のように改正する。",
        "第１条中「Ａ」を「Ｂ」に改める。",
        "第２条　横浜市Ｃ条例（平成 26 年２月横浜市条例第６号）の一部を次のように改正する。",
        "　題名を次のように改める。",
        "　　横浜市Ｄの防止等並びに空",
        "　　き缶等の散乱の防止に関する条例",
        "　目次中「Ｃ」を「Ｄ」に改める。",
      ])
    ).toEqual([
      { name: "横浜市A条例", action: "変える" },
      {
        name: "横浜市C条例",
        action: "変える",
        newName: "横浜市Dの防止等並びに空き缶等の散乱の防止に関する条例",
      },
    ]);
  });

  it("短い名前だけで書かれた条例があれば、読めないと知らせる", () => {
    expect(() =>
      readChanges(["６　情報公開条例の一部を次のように改正する。"])
    ).toThrow("短い名前");
  });

  it("条例を変えるための条例は入れない", () => {
    expect(
      readChanges([
        "第３条　横浜市Ａ条例等の一部を改正する条例（平成 31 年３月横浜市条例第 21 号）の一部を次のように改正する。",
      ])
    ).toEqual([]);
  });

  it("文字の対応が壊れている PDF は、一部が読めても、読めないと知らせる", () => {
    expect(() =>
      readChanges(["ᶓ὾ᕷᆅ༊ࢭ", "横浜市地区センター条例（抜粋）"])
    ).toThrow("文字が読めません");
    expect(() => readChanges(["ᕷ➨ྕ㆟᱌"])).toThrow("文字が読めません");
  });
});

describe("ordinanceBills", () => {
  const bill = (key: string, name: string, kind = "bill") => ({
    key,
    billNumber: key.split(":")[1],
    name,
    kind,
    submittedOn: "2026-01-28",
    pdfUrl: "https://www.city.yokohama.lg.jp/a.pdf",
    result: "可決",
  });
  const session = {
    slug: "r08-1",
    periodStart: "2026-01-28",
    bills: [
      bill("r08-1:市第1号議案", "横浜市A条例の一部改正"),
      bill("r08-1:市第2号議案", "令和8年度横浜市一般会計予算"),
      bill("r08-1:市第3号議案", "横浜市B条例の制定"),
      bill("r08-1:請願第1号", "横浜市C条例の制定について", "petition"),
    ],
  } as unknown as ScrapedSession;

  it("条例の議案だけ（予算や請願は入れない）", () => {
    expect(ordinanceBills([session]).map((b) => b.key)).toEqual([
      "r08-1:市第1号議案",
      "r08-1:市第3号議案",
    ]);
  });
});

describe("buildOrdinanceChanges", () => {
  const source = (key: string) => ({ key, billId: key, pdfUrl: key });

  it("読んだ議案は取りに行かず、読めない議案は印を付けて残す", async () => {
    const asked: string[] = [];
    const { bills, notes } = await buildOrdinanceChanges(
      [source("a"), source("b")],
      [
        {
          billId: "a",
          key: "a",
          changes: [{ name: "横浜市A条例", action: "変える" }],
        },
        { billId: "b", key: "b", changes: [], unread: true },
      ],
      async (url) => {
        asked.push(url);
        throw new Error("つながりません");
      }
    );
    expect(asked).toEqual(["b"]);
    expect(bills[0].changes).toHaveLength(1);
    expect(bills[1].unread).toBe(true);
    expect(notes).toEqual(["b: つながりません"]);
  });

  it("続けてつながらなければ、残りは取りに行かない", async () => {
    let asked = 0;
    await buildOrdinanceChanges(
      ["a", "b", "c", "d", "e"].map(source),
      [],
      async () => {
        asked++;
        throw new Error("つながりません");
      }
    );
    expect(asked).toBe(3);
  });
});
