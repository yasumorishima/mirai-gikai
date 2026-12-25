import { describe, expect, it } from "vitest";
import {
  buildManagers,
  type ManagerBill,
  managerBills,
  managerName,
  readDesignations,
  readPeriod,
  type TablePage,
} from "./managers";
import type { ScrapedSession } from "./types";

/** 縦の線 x0〜x4・横の線 ys の表。cells は行ごとの 4 つの欄 */
function page(
  ys: number[],
  cells: string[][],
  { openBottom = false, extra = [] as TablePage["lines"] } = {}
): TablePage {
  const xs = [88, 174, 260, 406, 509];
  const [top, bottom] = [ys[0], ys[ys.length - 1]];
  const drawn = openBottom ? ys.slice(0, -1) : ys;
  return {
    lines: [
      ...xs.map((x) => ({ from: { x, y: top }, to: { x, y: bottom } })),
      ...drawn.map((y) => ({ from: { x: 88, y }, to: { x: 509, y } })),
      ...extra,
    ],
    items: cells.flatMap((row, r) =>
      row.flatMap((cell, c) =>
        cell
          .split("\n")
          .flatMap((s, i) =>
            s ? [{ s, x: xs[c] + 7, y: ys[r] - 14 - i * 18, width: 20 }] : []
          )
      )
    ),
  };
}

const HEAD = ["名 称", "所 在 地", "名 称", "指 定 の 期 間"];
const TERM = "令和８年４月１日か\nら令和13年３月31日\nまで";

describe("readDesignations", () => {
  it("「同」は上の行と同じ。代表者の名前は入れない", () => {
    const rows = readDesignations([
      page(
        [700, 670, 600, 530],
        [
          HEAD,
          ["甲公会\n堂", "中区", "株式会社あ\n代表取締役 山田 太郎", TERM],
          ["乙公会堂（ホールに\n限る。）", "同", "同", "同"],
        ]
      ),
    ]);
    const same = {
      manager: "株式会社あ",
      from: "2026-04-01",
      until: "2031-03-31",
    };
    expect(rows).toEqual([
      { facility: "甲公会堂", ...same },
      { facility: "乙公会堂（ホールに限る。）", ...same },
    ]);
  });

  it("下の線の無いページの最後の行も読み、次のページの続きをつなぐ", () => {
    const rows = readDesignations([
      page([700, 670, 600], [HEAD, ["甲公園、", "中区", "い会", TERM]], {
        openBottom: true,
      }),
      page(
        [760, 720, 650],
        [
          ["乙公園", "", "", ""],
          ["丙公園", "同", "う会", "同"],
        ]
      ),
    ]);
    expect(rows.map((r) => [r.facility, r.manager])).toEqual([
      ["甲公園、乙公園", "い会"],
      ["丙公園", "う会"],
    ]);
  });

  it("欄の中の小さな枠は、列に数えない", () => {
    const extra = [177, 258].map((x) => ({
      from: { x, y: 660 },
      to: { x, y: 630 },
    }));
    expect(
      readDesignations([
        page([700, 670, 600], [HEAD, ["甲", "中区", "い会", TERM]], { extra }),
      ])
    ).toHaveLength(1);
  });

  it("読めない期間・外字・表の無い PDF は、黙って通さない", () => {
    const one = (name: string, term: string) => () =>
      readDesignations([
        page([700, 670, 600], [HEAD, [name, "中区", "い会", term]]),
      ]);
    expect(one("甲", "来年まで")).toThrow("期間が読めません");
    expect(one("甲\ue001", TERM)).toThrow("外字");
    expect(() => readDesignations([{ items: [], lines: [] }])).toThrow("表が");
  });
});

describe("managerName", () => {
  it.each([
    [
      ["社会福祉法人恩賜財団済生会", "支部長山田"],
      "社会福祉法人恩賜財団済生会",
    ],
    [["あ・い共同事業体", "代表者", "株式会社あ"], "あ・い共同事業体"],
    [["株式会社う00代表取締役00山田"], "株式会社う"],
    [["有隣堂グループ"], "有隣堂グループ"],
  ])("%s", (lines, name) => {
    expect(managerName(lines)).toBe(name);
  });
});

describe("readPeriod", () => {
  it.each([
    ["令和5年3月31日から同年6月1日まで", "2023-03-31", "2023-06-01"],
    ["平成28年4月1日から令和元年5月31日まで", "2016-04-01", "2019-05-31"],
    ["甲の供用開始の日から令和9年3月31日まで", null, "2027-03-31"],
  ])("%s", (text, from, until) => {
    expect(readPeriod(text)).toEqual({ from, until });
  });
});

describe("buildManagers", () => {
  const source = (key: string) => ({ key, billId: key, pdfUrl: key });

  it("読んである議案は取りに行かず、読めない議案は印を付けて、次にまた読む", async () => {
    const asked: string[] = [];
    const known: ManagerBill[] = [
      { billId: "x", key: "x", rows: [] },
      { billId: "y", key: "y", rows: [], unread: true },
    ];
    const { bills, notes } = await buildManagers(
      [source("x"), source("y")],
      known,
      async (url) => {
        asked.push(url);
        throw new Error("PDF 404");
      }
    );
    expect(asked).toEqual(["y"]);
    expect(bills).toEqual(known);
    expect(notes).toEqual(["y: PDF 404"]);
  });

  it("続けてつながらないときは、残りを取りに行かない", async () => {
    let asked = 0;
    const { notes } = await buildManagers(
      ["a", "b", "c", "d", "e"].map(source),
      [],
      async () => {
        asked++;
        throw new Error("timeout");
      }
    );
    expect(asked).toBe(3);
    expect(notes).toHaveLength(5);
  });

  it("可決されて、要約がある議案だけを読む", () => {
    const bill = (n: number, result: string | null) => ({
      key: `r08-4:市第${n}号議案`,
      billNumber: `市第${n}号議案`,
      name: "公会堂の指定管理者の指定",
      kind: "bill",
      submitter: "市長提出議案",
      submittedOn: "2026-12-04",
      pdfUrl: "https://example.com/a.pdf",
      result,
    });
    const session = {
      slug: "r08-4",
      bills: [bill(1, "可決"), bill(2, "撤回"), bill(3, null), bill(4, "可決")],
    } as unknown as ScrapedSession;
    expect(
      managerBills([session], (key) => !key.includes("第4号")).map((b) => b.key)
    ).toEqual(["r08-4:市第1号議案"]);
  });
});
