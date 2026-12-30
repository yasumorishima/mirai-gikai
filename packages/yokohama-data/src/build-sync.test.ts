import { describe, expect, it } from "vitest";
import {
  buildSyncPayload,
  type ContentFile,
  formatStarts,
  parseContentFile,
  parseStarts,
  parseWardsLine,
  type Start,
  uuidV5,
} from "./build-sync";
import type { Tag } from "./tags";
import type { ScrapedBill, ScrapedSession } from "./types";
import { WARDS } from "./wards";

const bill = (over: Partial<ScrapedBill>): ScrapedBill => ({
  key: "",
  billNumber: "",
  name: "架空の議案",
  kind: "bill",
  submitter: "市長提出議案",
  submittedOn: null,
  billType: null,
  category: "",
  pdfUrl: null,
  result: null,
  resultDocUrl: null,
  amendments: [],
  ...over,
});

const session = (slug: string, bills: ScrapedBill[]): ScrapedSession => ({
  slug,
  name: slug,
  year: 2021,
  sourceUrl: `https://www.city.yokohama.lg.jp/${slug}.html`,
  bills: bills.map((b) => ({ ...b, key: `${slug}:${b.billNumber}` })),
});

describe("uuidV5", () => {
  it("RFC 4122 の例と一致する（DNS 名前空間・www.example.com）", () => {
    expect(
      uuidV5("www.example.com", "6ba7b810-9dad-11d1-80b4-00c04fd430c8")
    ).toBe("2ed6657d-e927-568b-95e1-2665a8aea6a2");
  });
});

describe("buildSyncPayload", () => {
  const s3 = session("r03-3", [
    bill({
      billNumber: "市第1号議案",
      submittedOn: "2021-09-08",
      result: "可決",
    }),
    bill({
      billNumber: "請願第8号",
      kind: "petition",
      submitter: "請願",
      submittedOn: "2021-09-10",
      result: "継続審査",
    }),
  ]);
  const r1 = session("r03-r1", [
    bill({
      billNumber: "市第1号議案",
      submittedOn: "2021-05-20",
      result: "同意",
    }),
  ]);
  const s4 = session("r03-4", [
    bill({
      billNumber: "市第1号議案",
      submittedOn: "2021-11-30",
      result: "附帯意見を付し可決",
      amendments: [
        { pdfUrl: null, proposers: "架空君ほか3名", result: "否決" },
      ],
    }),
    bill({
      billNumber: "請願第8号",
      kind: "petition",
      submitter: "前の会期からの継続",
      result: "不採択",
    }),
    bill({
      billNumber: "令和2年度請願第9号",
      kind: "petition",
      submitter: "前の会期からの継続",
      result: "不採択",
    }),
  ]);
  const payload = buildSyncPayload([s4, s3, r1]);

  it("会期を最初の提出日の順に並べ、最新だけを is_active にする", () => {
    expect(
      payload.sessions.map((s) => [
        s.slug,
        s.start_date,
        s.end_date,
        s.is_active,
      ])
    ).toEqual([
      ["r03-r1", "2021-05-20", "2021-05-20", false],
      ["r03-3", "2021-09-08", "2021-09-10", false],
      ["r03-4", "2021-11-30", null, true],
    ]);
  });

  it("いちばん新しい回の要約がまだ無いあいだは、要約のある回を is_active にする", () => {
    const summaryOf = (slug: string, billNumber: string) =>
      (["normal", "hard"] as const).map((level) => ({
        slug,
        billNumber,
        level,
        title: "題",
        summary: "短い説明",
        content: "本文",
        tags: [],
        starts: [],
        wards: [],
      }));
    const activeOf = (files: ReturnType<typeof summaryOf>) =>
      buildSyncPayload([s4, s3, r1], files)
        .sessions.filter((s) => s.is_active)
        .map((s) => [s.slug, s.end_date]);
    expect(activeOf(summaryOf("r03-3", "市第1号議案"))).toEqual([
      ["r03-3", "2021-09-10"],
    ]);
    expect(
      activeOf([
        ...summaryOf("r03-3", "市第1号議案"),
        ...summaryOf("r03-4", "市第1号議案"),
      ])
    ).toEqual([["r03-4", null]]);
  });

  it("市会の日程の会期があれば初日・最終日はそれを使い、無い会期は提出日の目安のまま", () => {
    const p = buildSyncPayload([s4, s3, r1], [], undefined, {
      "r03-3": { start: "2021-09-10", end: "2021-10-22", source: "past" },
      "r03-4": { start: "2021-11-30", end: "2021-12-21", source: "schedule" },
    });
    expect(
      p.sessions.map((s) => [s.slug, s.start_date, s.end_date, s.is_active])
    ).toEqual([
      ["r03-r1", "2021-05-20", "2021-05-20", false],
      // 並び順は最初の提出日のまま（会期の初日に変えても順は変えない）
      ["r03-3", "2021-09-10", "2021-10-22", false],
      ["r03-4", "2021-11-30", "2021-12-21", true],
    ]);
  });

  it("番号が同じでも会期が違えば別の議案（id は会期つきの鍵から決まる）", () => {
    const ids = payload.bills
      .filter((b) => b.bill_number === "市第1号議案")
      .map((b) => b.id);
    expect(new Set(ids).size).toBe(3);
    expect(ids).toContain(uuidV5("bill:r03-3:市第1号議案"));
  });

  it("継続した請願は前の会期の行に最終の結果を書き、重複の行は作らない", () => {
    const petitions = payload.bills.filter(
      (b) => b.bill_number === "請願第8号"
    );
    expect(petitions).toHaveLength(1);
    expect(petitions[0]).toMatchObject({
      id: uuidV5("bill:r03-3:請願第8号"),
      status: "rejected",
      status_note: "継続審査",
    });
  });

  it("前の会期に元の行が無い継続の請願は、その会期の行として残す", () => {
    expect(
      payload.bills.find((b) => b.bill_number === "令和2年度請願第9号")
    ).toMatchObject({
      status: "rejected",
      published_at: null,
    });
  });

  it("継続が続き、臨時会をはさんでも、最初の行に最終の結果を書く。結果が空のあいだは継続のまま", () => {
    const a = session("r05-3", [
      bill({
        billNumber: "市第9号議案",
        submittedOn: "2023-09-01",
        result: "継続審査",
      }),
    ]);
    const r = session("r05-r1", [
      bill({
        billNumber: "市第1号議案",
        submittedOn: "2023-10-01",
        result: "同意",
      }),
    ]);
    const b = session("r05-4", [
      bill({
        billNumber: "市第10号議案",
        submittedOn: "2023-11-20",
        result: "可決",
      }),
      bill({
        billNumber: "市第9号議案",
        submitter: "前の会期からの継続",
        result: "継続審査",
      }),
    ]);
    const c = session("r06-1", [
      bill({
        billNumber: "市第1号議案",
        submittedOn: "2024-02-01",
        result: null,
      }),
      bill({
        billNumber: "令和5年度市第9号議案",
        submitter: "前の会期からの継続",
        result: null,
      }),
    ]);
    const p = buildSyncPayload([a, r, b, c]);
    const rows = p.bills.filter((x) => x.bill_number.endsWith("市第9号議案"));
    expect(rows.map((x) => [x.id, x.status])).toEqual([
      [uuidV5("bill:r05-3:市第9号議案"), "in_committee"],
    ]);
    const d = session("r06-2", [
      bill({
        billNumber: "市第20号議案",
        submittedOn: "2024-05-20",
        result: "可決",
      }),
      bill({
        billNumber: "令和5年度市第9号議案",
        submitter: "前の会期からの継続",
        result: "否決",
      }),
      // 年度（2024）が違う同じ番号は、2023 年度の行に当てない
      bill({
        billNumber: "市第9号議案",
        submitter: "前の会期からの継続",
        result: "可決",
      }),
    ]);
    const p2 = buildSyncPayload([a, r, b, c, d]);
    expect(
      p2.bills
        .filter((x) => x.bill_number.endsWith("市第9号議案"))
        .map((x) => [x.id, x.status])
    ).toEqual([
      [uuidV5("bill:r05-3:市第9号議案"), "rejected"],
      [uuidV5("bill:r06-2:市第9号議案"), "approved"],
    ]);
  });

  it("会期が 1 つも無ければ止める（空の payload で全部消さない）", () => {
    expect(() => buildSyncPayload([])).toThrow();
  });

  it("可決のほかの、認めたという結果は原文を status_note に残す（サイトの札が見る）", () => {
    for (const result of ["認定", "同意", "承認", "追認"]) {
      const row = buildSyncPayload([
        session("r03-2", [
          bill({
            billNumber: "市第1号議案",
            submittedOn: "2021-05-20",
            result,
          }),
        ]),
      ]).bills[0];
      expect(row).toMatchObject({ status: "approved", status_note: result });
    }
  });

  it("諮問への答申は、原文を status_note に残す（サイトの札「異議なしと答申」が見る）", () => {
    const row = buildSyncPayload([
      session("r03-2", [
        bill({
          billNumber: "諮問市第1号",
          submittedOn: "2021-05-20",
          result: "異議のない旨答申",
        }),
      ]),
    ]).bills[0];
    expect(row).toMatchObject({
      status: "approved",
      status_note: "異議のない旨答申",
    });
  });

  it("表記の原文と修正の動議を status_note に残す", () => {
    expect(
      payload.bills.find((b) => b.id === uuidV5("bill:r03-4:市第1号議案"))
    ).toMatchObject({
      status: "approved",
      status_note: "附帯意見を付し可決／修正の動議（架空君ほか3名）：否決",
      published_at: "2021-11-30T00:00:00+09:00",
    });
  });
});

describe("要約（bill_contents）", () => {
  const s = session("r08-4", [
    bill({
      billNumber: "市第58号議案",
      submittedOn: "2026-11-20",
      result: null,
    }),
    bill({
      billNumber: "市第59号議案",
      submittedOn: "2026-11-20",
      result: null,
    }),
  ]);
  const file = (
    billNumber: string,
    level: "normal" | "hard",
    tags: string[] = [],
    starts: Start[] = []
  ): ContentFile => ({
    slug: "r08-4",
    billNumber,
    level,
    title: `題 ${level}`,
    summary: `要約 ${level}`,
    content: `# 題 ${level}\n\n本文`,
    tags,
    starts,
    wards: [],
  });

  it("normal と hard の 2 行を、議案の id に結んで作る", () => {
    const p = buildSyncPayload(
      [s],
      [file("市第58号議案", "normal"), file("市第58号議案", "hard")]
    );
    const billId = uuidV5("bill:r08-4:市第58号議案");
    expect(p.contents).toEqual([
      {
        id: uuidV5("content:r08-4:市第58号議案:normal"),
        bill_id: billId,
        difficulty_level: "normal",
        title: "題 normal",
        summary: "要約 normal",
        content: "# 題 normal\n\n本文",
      },
      expect.objectContaining({ bill_id: billId, difficulty_level: "hard" }),
    ]);
  });

  it("始まる日（starts:）を hard に書いたら止める", () => {
    expect(() =>
      buildSyncPayload(
        [s],
        [
          file("市第58号議案", "normal"),
          file("市第58号議案", "hard", [], [{ date: "2027-04-01" }]),
        ]
      )
    ).toThrow(/normal の要約にだけ/);
  });

  it("区（wards:）を hard に書いたら止める", () => {
    expect(() =>
      buildSyncPayload(
        [s],
        [
          file("市第58号議案", "normal"),
          { ...file("市第58号議案", "hard"), wards: ["中区"] },
        ]
      )
    ).toThrow(/区（wards:）は normal の要約にだけ/);
  });

  it("要約が無い議案は行を作らない（要約ファイルが無くても動く）", () => {
    expect(buildSyncPayload([s]).contents).toEqual([]);
  });

  it("片方だけ・重複・対応する議案が無いときは止める", () => {
    expect(() =>
      buildSyncPayload([s], [file("市第58号議案", "normal")])
    ).toThrow(/片方だけ/);
    expect(() =>
      buildSyncPayload(
        [s],
        [file("市第58号議案", "normal"), file("市第58号議案", "normal")]
      )
    ).toThrow(/重複/);
    expect(() =>
      buildSyncPayload(
        [s],
        [file("市第99号議案", "normal"), file("市第99号議案", "hard")]
      )
    ).toThrow(/対応する議案がありません/);
  });

  it("先頭の title・summary を読み、形が違えば止める", () => {
    expect(
      parseContentFile(
        "---\ntitle: 題\nsummary: 要約\n---\n# 題\n\n本文\n",
        "x"
      )
    ).toEqual({
      title: "題",
      summary: "要約",
      content: "# 題\n\n本文",
      tags: [],
      starts: [],
      wards: [],
    });
    expect(
      parseContentFile(
        "\uFEFF---\r\ntitle: 題\r\nsummary: 要約\r\n---\r\n本文",
        "x"
      ).content
    ).toBe("本文");
    expect(() =>
      parseContentFile("title: 題\nsummary: 要約\n本文", "x")
    ).toThrow(/先頭の形/);
    expect(() =>
      parseContentFile("---\nsummary: 要約\ntitle: 題\n---\n本文", "x")
    ).toThrow(/先頭の形/);
    expect(() =>
      parseContentFile("---\ntitle: 題\nsummary: 要約\n---\n  \n", "x")
    ).toThrow(/空/);
  });

  it("tags: の行（無くてよい）を「,」「、」で区切って読む", () => {
    expect(
      parseContentFile(
        "---\ntitle: 題\nsummary: 要約\ntags: 交通, 予算・税・料金\n---\n本文",
        "x"
      ).tags
    ).toEqual(["交通", "予算・税・料金"]);
    expect(
      parseContentFile(
        "---\ntitle: 題\nsummary: 要約\ntags:交通、 福祉・医療 \n---\n本文",
        "x"
      ).tags
    ).toEqual(["交通", "福祉・医療"]);
    expect(() =>
      parseContentFile("---\ntitle: 題\nsummary: 要約\ntags: \n---\n本文", "x")
    ).toThrow(/テーマが空/);
    // tags は summary のあとだけ
    expect(() =>
      parseContentFile(
        "---\ntags: 交通\ntitle: 題\nsummary: 要約\n---\n本文",
        "x"
      )
    ).toThrow(/先頭の形/);
  });

  it("wards: を starts: のあとに読み、区の一覧に合わなければ止める", () => {
    const read = (line: string) =>
      parseContentFile(
        `---\ntitle: 題\nsummary: 要約\ntags: 交通\nstarts: 2027-04-01\n${line}\n---\n本文`,
        "x"
      ).wards;
    expect(read("wards: 西区、 中区")).toEqual(["西区", "中区"]);
    expect(() => read("wards: ")).toThrow(/区が空/);
    expect(() => read("wards: 川崎区")).toThrow(/横浜市の区でない/);
    expect(() => read("wards: 中区, 中区")).toThrow(/2 回/);
    expect(() => read("wards: 中区, 西区")).toThrow(/市の並びの順/);
  });

  it("wards: にすべての区は書けない（市の全体の議案）", () => {
    expect(() => parseWardsLine(WARDS.join(", "), "x")).toThrow(/すべての区/);
    expect(parseWardsLine("鶴見区", "x")).toEqual(["鶴見区"]);
  });
});

describe("テーマ（tags・bills_tags）", () => {
  const s = session("r08-4", [
    bill({
      billNumber: "市第58号議案",
      submittedOn: "2026-11-20",
      result: null,
    }),
  ]);
  const tags: Tag[] = [
    { name: "交通", emoji: "🚌", description: "バスなど" },
    {
      name: "予算・税・料金",
      emoji: "💴",
      description: "予算など",
      featuredPriority: 1,
    },
    { name: "福祉・医療", emoji: "🏥", description: "病院など" },
  ];
  const file = (level: "normal" | "hard", t: string[] = []): ContentFile => ({
    slug: "r08-4",
    billNumber: "市第58号議案",
    level,
    title: "題",
    summary: "要約",
    content: "本文",
    tags: t,
    starts: [],
    wards: [],
  });

  it("一覧の行と、normal に書いたテーマのつながりを作る", () => {
    const p = buildSyncPayload(
      [s],
      [file("normal", ["交通", "予算・税・料金"]), file("hard")],
      tags
    );
    expect(p.tags).toEqual([
      {
        id: uuidV5("tag:交通"),
        label: "交通🚌",
        description: "バスなど",
        featured_priority: null,
      },
      expect.objectContaining({
        label: "予算・税・料金💴",
        featured_priority: 1,
      }),
      expect.objectContaining({ label: "福祉・医療🏥" }),
    ]);
    const billId = uuidV5("bill:r08-4:市第58号議案");
    expect(p.bill_tags).toEqual([
      { bill_id: billId, tag_id: uuidV5("tag:交通") },
      { bill_id: billId, tag_id: uuidV5("tag:予算・税・料金") },
    ]);
  });

  it("一覧を渡さなければテーマに触れない（payload に tags を付けない）", () => {
    const p = buildSyncPayload([s], [file("normal", ["交通"]), file("hard")]);
    expect(p).not.toHaveProperty("tags");
    expect(p).not.toHaveProperty("bill_tags");
  });

  it("一覧に無い・hard に書いた・重複・多すぎるテーマは止める", () => {
    const run =
      (n: string[], h: string[] = []) =>
      () =>
        buildSyncPayload([s], [file("normal", n), file("hard", h)], tags);
    expect(run(["道路"])).toThrow(/一覧.*に無いテーマ/);
    expect(run(["交通"], ["交通"])).toThrow(/normal の要約にだけ/);
    expect(run(["交通", "交通"])).toThrow(/重複/);
    expect(run(["交通", "予算・税・料金", "福祉・医療"])).toThrow(/2 つまで/);
  });
});

describe("始まる日（starts:）", () => {
  it("日付と何がを読み、日付の順に並べる", () => {
    expect(parseStarts("2027-04-01 占用料 / 2027-01-01", "x")).toEqual([
      { date: "2027-01-01" },
      { date: "2027-04-01", what: "占用料" },
    ]);
  });

  it("日付の形が違う・無い日付・空は止める", () => {
    expect(() => parseStarts("令和9年4月1日", "x")).toThrow(/形が違います/);
    expect(() => parseStarts("2027-02-30", "x")).toThrow(/形が違います/);
    expect(() => parseStarts(" ", "x")).toThrow(/日付が空/);
    expect(() => parseStarts("2027-04-01 /  / 2027-05-01", "x")).toThrow(
      /空の区切り/
    );
    expect(() => parseStarts("2027-04-01 a / 2027-04-01 b", "x")).toThrow(
      /同じ日付が 2 回/
    );
  });

  it("書き出しと読み込みで同じに戻る（区切りの文字は何がの中では使わない）", () => {
    const starts: Start[] = [
      { date: "2026-04-01", what: "給料表（さかのぼって）" },
      { date: "2027-01-01", what: "A / B" },
    ];
    const line = formatStarts(starts);
    expect(line).toBe("2026-04-01 給料表（さかのぼって） / 2027-01-01 A・B");
    expect(parseStarts(line, "x")).toEqual([
      starts[0],
      { date: "2027-01-01", what: "A・B" },
    ]);
  });

  it("要約の先頭で、tags: の後ろに書ける", () => {
    expect(
      parseContentFile(
        "---\ntitle: 題\nsummary: 要約\ntags: 交通\nstarts: 2027-04-01\n---\n本文",
        "x"
      ).starts
    ).toEqual([{ date: "2027-04-01" }]);
    expect(
      parseContentFile(
        "---\ntitle: 題\nsummary: 要約\nstarts: 2027-04-01\n---\n本文",
        "x"
      ).starts
    ).toEqual([{ date: "2027-04-01" }]);
  });
});
