import { describe, expect, it } from "vitest";
import {
  cluster,
  findColumnHeadings,
  markOf,
  type PdfTextItem,
  parseLegend,
  parseVoteIndex,
  parseVoteLinkLabel,
  parseVotePage,
} from "./parse-votes";

// 市の賛否一覧の PDF を、向きをそろえたあとの座標（x＝行・y＝列）で作る。
// 実物と同じく、略称は x=76、議員の名前は x=87、表の行は x=133 から 13 ずつ、議員の列は y=275 から 10 ずつ。
const FACTIONS = [
  { abbr: "自", name: "自由民主党", members: ["白井", "青木", "大野"] },
  { abbr: "共", name: "日本共産党", members: ["古谷", "北谷"] },
  { abbr: "井", name: "井上さくら", members: ["井上"] },
];
const COLUMN_Y = (i: number) => 275 + i * 10;
const ROW_X = (i: number) => 133 + i * 13;

type RowSpec = {
  /** 番号の欄（分かれた字も書ける） */
  number: { s: string; y: number }[];
  title: { s: string; dx?: number }[];
  result: { s: string; dx?: number }[];
  report: { s: string; dx?: number }[];
  /** 議員ごとの印（"" は投票なし） */
  marks: string[];
};

function legendItems(): PdfTextItem[] {
  return FACTIONS.map((f, i) => ({
    s: `${f.abbr}･･･${f.name}`,
    x: 800,
    y: 36 + i * 40,
  }));
}

function page(rows: RowSpec[], opts: { headings?: boolean } = {}) {
  const items: PdfTextItem[] = [];
  if (opts.headings !== false) {
    items.push({ s: "結", x: 99, y: 209 }, { s: "委員会報告", x: 99, y: 236 });
  }
  let col = 0;
  for (const f of FACTIONS) {
    const first = col;
    for (const name of f.members) {
      // 名前は 1 字ずつ（「白井」の「井」は会派の略称と同じ字）
      [...name].forEach((ch, k) => {
        items.push({ s: ch, x: 87 + k * 10, y: COLUMN_Y(col) });
      });
      col++;
    }
    items.push({
      s: f.abbr,
      x: 76,
      y: (COLUMN_Y(first) + COLUMN_Y(col - 1)) / 2,
    });
  }
  rows.forEach((r, i) => {
    const x = ROW_X(i);
    for (const n of r.number) items.push({ s: n.s, x, y: n.y });
    for (const t of r.title) items.push({ s: t.s, x: x + (t.dx ?? 0), y: 75 });
    for (const t of r.result)
      items.push({ s: t.s, x: x + (t.dx ?? 0), y: 207 });
    for (const t of r.report)
      items.push({ s: t.s, x: x + (t.dx ?? 0), y: 238 });
    r.marks.forEach((m, c) => {
      if (m) items.push({ s: m, x, y: COLUMN_Y(c) });
    });
  });
  return items;
}

const row = (overrides: Partial<RowSpec>): RowSpec => ({
  number: [{ s: "市第47号議案", y: 38 }],
  title: [{ s: "横浜市の条例の一部改正" }],
  result: [{ s: "原案可決" }],
  report: [{ s: "原案可決" }],
  marks: ["○", "○", "○", "×", "×", "○"],
  ...overrides,
});

const legend = parseLegend(legendItems());

describe("parseVotePage", () => {
  it("会派ごとに賛成・反対・欠席を数える（名前の字が略称と同じでも見出しと取り違えない）", () => {
    const [r] = parseVotePage(
      page([row({ marks: ["○", "○", "／", "×", "×", "○"] })]),
      legend
    );
    expect(r.billNumber).toBe("市第47号議案");
    expect(r.motion).toBe("main");
    expect(r.result).toBe("原案可決");
    expect(r.committeeReport).toBe("原案可決");
    expect(r.factions).toEqual([
      { abbr: "自", name: "自由民主党", for: 2, against: 0, absent: 1 },
      { abbr: "共", name: "日本共産党", for: 0, against: 2, absent: 0 },
      { abbr: "井", name: "井上さくら", for: 1, against: 0, absent: 0 },
    ]);
  });

  it("「〇」（漢数字のゼロ）も賛成として数える", () => {
    const [r] = parseVotePage(
      page([row({ marks: ["〇", "〇", "〇", "〇", "〇", "×"] })]),
      legend
    );
    expect(r.factions.map((f) => [f.for, f.against])).toEqual([
      [3, 0],
      [2, 0],
      [0, 1],
    ]);
  });

  it("空白入りの番号・分かれた番号・「号」の抜けた番号を読む", () => {
    const rows = parseVotePage(
      page([
        row({ number: [{ s: "市第 128 号議案", y: 38 }] }),
        row({
          number: [
            { s: "請願第", y: 52 },
            { s: "５", y: 60 },
            { s: "号", y: 66 },
          ],
          result: [{ s: "不採択" }],
          report: [{ s: "不採択" }],
        }),
        row({ number: [{ s: "交第１議案", y: 52 }] }),
      ]),
      legend
    );
    expect(rows.map((r) => r.billNumber)).toEqual([
      "市第128号議案",
      "請願第5号",
      "交第1号議案",
    ]);
  });

  it.each(["―", "－"])("委員会報告の欄の「%s」は報告なしにする", (dash) => {
    const [r] = parseVotePage(page([row({ report: [{ s: dash }] })]), legend);
    expect(r.committeeReport).toBeNull();
  });

  it("修正の動議は提出者とともに読み、委員会報告の「―」は無しにする", () => {
    const [r] = parseVotePage(
      page([
        row({
          number: [{ s: "市第46号議案", y: 38 }],
          title: [
            { s: "給与の条例の一部改正に対する修正" },
            { s: "の動議（提出者：いそべ尚哉君ほか７名）", dx: 5 },
          ],
          result: [{ s: "否決", dx: 3 }],
          report: [{ s: "―", dx: 3 }],
        }),
      ]),
      legend
    );
    expect(r.motion).toBe("amendment");
    expect(r.proposers).toBe("いそべ尚哉君ほか7名");
    expect(r.result).toBe("否決");
    expect(r.committeeReport).toBeNull();
  });

  it("2 行に折り返した結果をつなげて読み、隣の行の件名を混ぜない", () => {
    const rows = parseVotePage(
      page([
        row({
          result: [
            { s: "附帯意見を付", dx: -2.6 },
            { s: "し原案可決", dx: 2.5 },
          ],
          report: [
            { s: "附帯意見を付", dx: -2.6 },
            { s: "し原案可決", dx: 2.5 },
          ],
        }),
        row({
          number: [{ s: "市第48号議案", y: 38 }],
          title: [{ s: "条例の制定" }],
        }),
      ]),
      legend
    );
    expect(rows[0].result).toBe("附帯意見を付し原案可決");
    expect(rows[0].committeeReport).toBe("附帯意見を付し原案可決");
    expect(rows.map((r) => r.motion)).toEqual(["main", "main"]);
  });

  it("番号が読めない行は、黙って捨てずに止める", () => {
    expect(() =>
      parseVotePage(
        page([
          row({
            number: [
              { s: "市第", y: 38 },
              { s: "47号", y: 80 },
            ],
          }),
        ]),
        legend
      )
    ).toThrow("議案番号が見つからない");
  });

  it("番号の欄が「―」の行（議長の辞職の許可など）は読まない", () => {
    const rows = parseVotePage(
      page([
        row({
          number: [{ s: "―", y: 53 }],
          title: [{ s: "議長の辞職" }],
          result: [{ s: "許可" }],
          report: [{ s: "―" }],
        }),
        row({}),
      ]),
      legend
    );
    expect(rows.map((r) => r.billNumber)).toEqual(["市第47号議案"]);
  });

  it("見出しの無いページは、前のページの見出しの位置で読む", () => {
    const first = page([row({})]);
    const headings = findColumnHeadings(first);
    expect(headings).toEqual({ resultY: 209, reportY: 236 });
    const second = page([row({ result: [{ s: "可決" }] })], {
      headings: false,
    });
    expect(() => parseVotePage(second, legend)).toThrow("見出し");
    expect(parseVotePage(second, legend, headings)[0].result).toBe("可決");
  });

  it("会派ごとに 1 列の古い形の表は読まない", () => {
    const items: PdfTextItem[] = [
      { s: "結", x: 99, y: 209 },
      { s: "委員会報告", x: 99, y: 236 },
      { s: "市第1号議案", x: 133, y: 38 },
    ];
    FACTIONS.forEach((f, i) => {
      items.push({ s: f.abbr, x: 76, y: COLUMN_Y(i) });
      items.push({ s: "人", x: 87, y: COLUMN_Y(i) });
      items.push({ s: "○", x: 133, y: COLUMN_Y(i) });
    });
    expect(parseVotePage(items, legend)).toEqual([]);
  });
});

describe("markOf", () => {
  it.each([
    ["○", "○"],
    ["〇", "○"],
    ["◯", "○"],
    ["×", "×"],
    ["／", "／"],
    ["/", "／"],
    ["除", "除"],
    ["井", null],
  ])("%s → %s", (s, want) => {
    expect(markOf(s)).toBe(want);
  });
});

describe("cluster", () => {
  it("近い値をまとめて平均を返す", () => {
    expect(cluster([10, 11, 20, 9.5], 2)).toEqual([10.166666666666666, 20]);
  });
});

describe("parseVoteLinkLabel", () => {
  it("全角数字の定例会・臨時会のリンクを読む", () => {
    expect(
      parseVoteLinkLabel("令和８年第４回定例会(12月15日議決)（PDF：133KB）")
    ).toEqual({ slug: "r08-4", month: 12, day: 15 });
    expect(
      parseVoteLinkLabel("令和５年第１回臨時会(６月27日議決)（PDF：90KB）")
    ).toEqual({ slug: "r05-r1", month: 6, day: 27 });
  });

  it("議決の日の無い古い形のリンクは読まない", () => {
    expect(parseVoteLinkLabel("令和２年第２回定例会（PDF：200KB）")).toBeNull();
  });
});

describe("parseVoteIndex", () => {
  it("議決の日ごとの PDF のリンクを、URL と日付にして集める", () => {
    const html = `<html><body>
      <a href="kaihabetsu.files/r8_4t_1215sanpi.pdf">令和８年第４回定例会(12月15日議決)（PDF：133KB）</a>
      <a href="kaihabetsu.files/old.pdf">令和２年第２回定例会（PDF：200KB）</a>
      <a href="other.html">令和８年第４回定例会(12月15日議決)</a>
    </body></html>`;
    expect(
      parseVoteIndex(
        html,
        "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/kaihabetsu.html"
      )
    ).toEqual([
      {
        slug: "r08-4",
        date: "2026-12-15",
        url: "https://www.city.yokohama.lg.jp/shikai/kiroku/kekka/kaihabetsu.files/r8_4t_1215sanpi.pdf",
      },
    ]);
  });
});
