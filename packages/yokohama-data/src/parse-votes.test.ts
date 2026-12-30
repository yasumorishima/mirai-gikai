import { describe, expect, it } from "vitest";
import {
  cluster,
  findColumnHeadings,
  markOf,
  motionOf,
  type PageLayout,
  type PdfTextItem,
  parseLegend,
  parseVoteDate,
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
const ROW_X = (i: number, gap = 13) => 133 + i * gap;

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

type PageOptions = {
  /** 「結果」「委員会報告」の見出しを置くか */
  headings?: boolean;
  /** 会派の略称と議員の名前を置くか（続きのページには無いことがある） */
  names?: boolean;
  /** 行の間隔 */
  rowGap?: number;
  /** 表全体の大きさ（2.4 倍の PDF がある） */
  scale?: number;
};

function page(rows: RowSpec[], opts: PageOptions = {}): PdfTextItem[] {
  const items: PdfTextItem[] = [];
  if (opts.headings !== false) {
    items.push({ s: "結", x: 99, y: 209 }, { s: "委員会報告", x: 99, y: 236 });
  }
  let col = 0;
  for (const f of opts.names === false ? [] : FACTIONS) {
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
    const x = ROW_X(i, opts.rowGap);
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
  const k = opts.scale ?? 1;
  return items.map((it) => ({ ...it, x: it.x * k, y: it.y * k }));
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
const rowsOf = (items: PdfTextItem[], previous: PageLayout | null = null) =>
  parseVotePage(items, legend, previous).rows;

describe("parseVotePage", () => {
  it("会派ごとに賛成・反対・欠席を数える（名前の字が略称と同じでも見出しと取り違えない）", () => {
    const [r] = rowsOf(page([row({ marks: ["○", "○", "／", "×", "×", "○"] })]));
    expect(r.billNumber).toBe("市第47号議案");
    expect(r.motion).toBe("main");
    expect(r.result).toBe("原案可決");
    expect(r.committeeReport).toBe("原案可決");
    expect(r.factions).toEqual([
      {
        abbr: "自",
        name: "自由民主党",
        for: 2,
        against: 0,
        absent: 1,
        excluded: 0,
      },
      {
        abbr: "共",
        name: "日本共産党",
        for: 0,
        against: 2,
        absent: 0,
        excluded: 0,
      },
      {
        abbr: "井",
        name: "井上さくら",
        for: 1,
        against: 0,
        absent: 0,
        excluded: 0,
      },
    ]);
  });

  it("「〇」（漢数字のゼロ）も賛成として数える", () => {
    const [r] = rowsOf(
      page([row({ marks: ["〇", "〇", "〇", "〇", "〇", "×"] })])
    );
    expect(r.factions.map((f) => [f.for, f.against])).toEqual([
      [3, 0],
      [2, 0],
      [0, 1],
    ]);
  });

  it("空白入りの番号・分かれた番号・「号」の抜けた番号を読む", () => {
    const rows = rowsOf(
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
      ])
    );
    expect(rows.map((r) => r.billNumber)).toEqual([
      "市第128号議案",
      "請願第5号",
      "交第1号議案",
    ]);
  });

  it.each(["―", "－"])("委員会報告の欄の「%s」は報告なしにする", (dash) => {
    const [r] = rowsOf(page([row({ report: [{ s: dash }] })]));
    expect(r.committeeReport).toBeNull();
  });

  it("修正の動議は提出者とともに読み、委員会報告の「―」は無しにする", () => {
    const [r] = rowsOf(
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
      ])
    );
    expect(r.motion).toBe("amendment");
    expect(r.proposers).toBe("いそべ尚哉君ほか7名");
    expect(r.result).toBe("否決");
    expect(r.committeeReport).toBeNull();
  });

  it("2 行に折り返した結果をつなげて読み、隣の行の件名を混ぜない", () => {
    const rows = rowsOf(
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
      ])
    );
    expect(rows[0].result).toBe("附帯意見を付し原案可決");
    expect(rows[0].committeeReport).toBe("附帯意見を付し原案可決");
    expect(rows.map((r) => r.motion)).toEqual(["main", "main"]);
  });

  it("番号が読めない行は、黙って捨てずに止める", () => {
    expect(() =>
      rowsOf(
        page([
          row({
            number: [
              { s: "市第", y: 38 },
              { s: "47号", y: 80 },
            ],
          }),
        ])
      )
    ).toThrow("議案番号が見つからない");
  });

  it("番号の欄が空の「議員派遣」の行は読まない", () => {
    const rows = rowsOf(
      page([
        row({
          number: [],
          title: [{ s: "議員派遣" }],
          result: [{ s: "実施決定" }],
          report: [{ s: "―" }],
        }),
        row({}),
      ])
    );
    expect(rows.map((r) => r.billNumber)).toEqual(["市第47号議案"]);
  });

  it("番号の欄が「―」の行（議長の辞職の許可など）は読まない", () => {
    const rows = rowsOf(
      page([
        row({
          number: [{ s: "―", y: 53 }],
          title: [{ s: "議長の辞職" }],
          result: [{ s: "許可" }],
          report: [{ s: "―" }],
        }),
        row({}),
      ])
    );
    expect(rows.map((r) => r.billNumber)).toEqual(["市第47号議案"]);
  });

  it("線で引かれた「／」を欠席に数える（2 本重なっていても 1 人・字の印がある欄と表の外は数えない）", () => {
    const items = page([row({ marks: ["○", "○", "", "×", "×", "○"] })]);
    const x = ROW_X(0) + 1;
    const slashes = [
      { x, y: COLUMN_Y(2) + 4 },
      { x, y: COLUMN_Y(2) + 4 },
      { x, y: COLUMN_Y(0) },
      { x, y: 100 },
      { x: 700, y: COLUMN_Y(2) },
    ];
    const [r] = parseVotePage(items, legend, null, { slashes }).rows;
    expect(r.factions[0]).toMatchObject({ for: 2, against: 0, absent: 1 });
    expect(r.factions[1].absent).toBe(0);
  });

  it("議長の列の斜線は数えない。議長の列が見つからなければ止める", () => {
    const items = page([row({ marks: ["○", "", "○", "×", "×", "○"] })]);
    const slashes = [{ x: ROW_X(0), y: COLUMN_Y(1) }];
    const read = (chair: string) =>
      parseVotePage(items, legend, null, { slashes, chair }).rows;
    expect(read("青木")[0].factions[0].absent).toBe(0);
    expect(() => read("山田")).toThrow("議長");
  });

  it("見出しも会派の略称も議員の名前も無い続きのページは、前のページの表の形で読む", () => {
    expect(findColumnHeadings(page([row({})]))).toEqual({
      resultY: 209,
      reportY: 236,
    });
    const { layout } = parseVotePage(page([row({})]), legend);
    const second = page(
      [
        row({
          number: [{ s: "請願第53号", y: 38 }],
          result: [{ s: "不採択" }],
          marks: ["○", "○", "○", "×", "×", "×"],
        }),
      ],
      { headings: false, names: false }
    );
    expect(() => rowsOf(second)).toThrow("見出し");
    const [r] = rowsOf(second, layout);
    expect(r.billNumber).toBe("請願第53号");
    expect(r.result).toBe("不採択");
    expect(r.factions.map((f) => [f.abbr, f.for, f.against])).toEqual([
      ["自", 3, 0],
      ["共", 0, 2],
      ["井", 0, 1],
    ]);
  });

  it("見出しはあるのに会派の略称が無く、前のページも無いときは止める", () => {
    expect(() => rowsOf(page([row({})], { names: false }))).toThrow(
      "会派の略称"
    );
  });

  it("2.4 倍の大きさの表でも、折り返した結果を読む", () => {
    const [r] = rowsOf(
      page(
        [
          row({
            result: [
              { s: "附帯意見を付", dx: -2.6 },
              { s: "し原案可決", dx: 2.5 },
            ],
          }),
        ],
        { scale: 2.4 }
      )
    );
    expect(r.result).toBe("附帯意見を付し原案可決");
  });

  it("行の間隔が狭い表で、番号の欄が「―」の行は隣の行の番号を取らない", () => {
    const rows = rowsOf(
      page(
        [
          row({}),
          row({
            number: [{ s: "―", y: 53 }],
            title: [{ s: "議長の辞職" }],
            result: [{ s: "許可" }],
            report: [{ s: "―" }],
          }),
          row({ number: [{ s: "市第48号議案", y: 38 }] }),
        ],
        { rowGap: 10.5 }
      )
    );
    expect(rows.map((r) => r.billNumber)).toEqual([
      "市第47号議案",
      "市第48号議案",
    ]);
  });

  it("除斥（除）を数える", () => {
    const [r] = rowsOf(
      page([row({ marks: ["除", "除", "○", "○", "○", "○"] })])
    );
    expect(r.factions[0]).toMatchObject({ for: 1, excluded: 2 });
  });

  it("組み替えを求める動議は、議案そのものと分けて読む", () => {
    const [r] = rowsOf(
      page([
        row({
          number: [{ s: "市第101号議案", y: 38 }],
          title: [
            { s: "令和３年度横浜市一般会計予算等の組み替えを求める" },
            { s: "動議（提出者：古谷靖彦君ほか８名）", dx: 5 },
          ],
          result: [{ s: "否決" }],
          report: [{ s: "―" }],
        }),
      ])
    );
    expect(r.motion).toBe("rearrangement");
    expect(r.proposers).toBe("古谷靖彦君ほか8名");
  });

  it("凡例に無い略称があって列がずれるときは止める", () => {
    const partial = new Map([...legend].filter(([abbr]) => abbr !== "井"));
    expect(() => parseVotePage(page([row({})]), partial)).toThrow(
      "会派の見出しと議員の列が合わない"
    );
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
    expect(rowsOf(items)).toEqual([]);
  });
});

describe("motionOf", () => {
  it.each([
    ["横浜市の条例の一部改正", "main"],
    ["条例の一部改正に対する修正の動議（提出者：A君ほか1名）", "amendment"],
    ["予算等の組み替えを求める動議（提出者：A君ほか1名）", "rearrangement"],
    ["予算等の組替えを求める動議", "rearrangement"],
  ])("%s → %s", (title, want) => {
    expect(motionOf(title)).toBe(want);
  });

  it("知らない種類の動議は止める", () => {
    expect(() => motionOf("議事の進め方に関する動議")).toThrow("動議");
  });
});

describe("parseLegend", () => {
  it("姓と名が分かれた 1 人の会派は、氏名をつなぐ（隣の会派や別の行はつながない）", () => {
    const l = parseLegend([
      { s: "太･･･太田", x: 800, y: 119 },
      { s: "正孝", x: 800, y: 143 },
      { s: "井･･･井上", x: 800, y: 159 },
      { s: "さくら", x: 800, y: 183 },
      { s: "無・・・無所属", x: 800, y: 200 },
      { s: "青", x: 640, y: 210 },
    ]);
    expect([...l.values()]).toEqual(["太田正孝", "井上さくら", "無所属"]);
  });

  it("略称が重なった凡例「憲･･･憲･･･…」は重なりを除く", () => {
    const l = parseLegend([
      { s: "憲･･･憲･･･立憲・無所属フォーラム", x: 800, y: 36 },
      { s: "維・・・日本維新の会", x: 800, y: 80 },
    ]);
    expect(l.get("憲")).toBe("立憲・無所属フォーラム");
    expect(l.get("維")).toBe("日本維新の会");
  });
});

describe("parseVoteDate", () => {
  it("PDF の 1 行目の日付を読む", () => {
    expect(
      parseVoteDate([{ s: "令和４年６月21日 本会議 議決結果", x: 37, y: 825 }])
    ).toBe("2022-06-21");
    expect(parseVoteDate([{ s: "議決結果", x: 37, y: 825 }])).toBeNull();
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

  it("議決の日の無い定例会のリンク（会期ごとの古い形）と令和2年の臨時会は読まない", () => {
    expect(parseVoteLinkLabel("令和２年第２回定例会（PDF：200KB）")).toBeNull();
    expect(parseVoteLinkLabel("令和２年第１回臨時会（PDF：134KB）")).toBeNull();
  });

  it("令和3年からの、日付の無い臨時会のリンクは日付なしで読む", () => {
    expect(parseVoteLinkLabel("令和４年第１回臨時会（PDF：204KB）")).toEqual({
      slug: "r04-r1",
      month: null,
      day: null,
    });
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
