import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { parseContentFile } from "./build-sync";
import {
  buildRequest,
  checkRules,
  classifyApiError,
  costOf,
  draftSchema,
  finalText,
  longestCommonRun,
  looksGarbled,
  materialOf,
  periodStart,
  pickStarts,
  readableRatio,
  StopError,
  safeLine,
  selectTargets,
  spentSince,
  tagGuide,
  toContentFile,
  usageOf,
} from "./summarize";
import type { ScrapedBill, ScrapedSession } from "./types";

function bill(slug: string, number: string, extra: Partial<ScrapedBill> = {}) {
  return {
    key: `${slug}:${number}`,
    billNumber: number,
    name: `${number}の議案`,
    kind: "bill",
    submitter: "市長提出議案",
    submittedOn: null,
    billType: null,
    category: "条例の制定",
    pdfUrl: null,
    result: "可決",
    resultDocUrl: null,
    amendments: [],
    ...extra,
  } satisfies ScrapedBill;
}

function session(
  slug: string,
  date: string,
  bills: ScrapedBill[]
): ScrapedSession {
  return {
    slug,
    name: `${slug} 定例会`,
    year: Number(date.slice(0, 4)),
    sourceUrl: `https://www.city.yokohama.lg.jp/${slug}.html`,
    bills: bills.map((b) => ({ ...b, submittedOn: b.submittedOn ?? date })),
  };
}

describe("selectTargets", () => {
  const sessions = [
    session("r08-3", "2026-09-01", [
      bill("r08-3", "市第1号議案"),
      bill("r08-3", "市第2号議案", { result: "継続審査" }),
    ]),
    session("r08-4", "2026-11-01", [
      bill("r08-4", "市第3号議案"),
      // 前の会期から継続：行は r08-3 にまとまるので、r08-4 では書かない
      bill("r08-4", "市第2号議案", {
        submitter: "前の会期からの継続",
        result: "可決",
      }),
      bill("r08-4", "市第4号議案"),
    ]),
  ];

  it("新しい会期から順に、要約の無い議案を選ぶ", () => {
    const t = selectTargets(sessions, new Set(), 10, null);
    expect(t.map((x) => x.key)).toEqual([
      "r08-4:市第3号議案",
      "r08-4:市第4号議案",
      "r08-3:市第1号議案",
      "r08-3:市第2号議案",
    ]);
  });

  it("要約のある議案は飛ばし、limit で止める", () => {
    const t = selectTargets(sessions, new Set(["r08-4:市第3号議案"]), 2, null);
    expect(t.map((x) => x.key)).toEqual([
      "r08-4:市第4号議案",
      "r08-3:市第1号議案",
    ]);
  });

  it("何度も書けなかった議案は選ばない", () => {
    const t = selectTargets(
      sessions,
      new Set(),
      10,
      null,
      new Set(["r08-4:市第3号議案"])
    );
    expect(t.map((x) => x.key)).not.toContain("r08-4:市第3号議案");
    expect(t).toHaveLength(3);
  });

  it("会期を絞れる", () => {
    const t = selectTargets(sessions, new Set(), 10, "r08-3");
    expect(t.map((x) => x.slug)).toEqual(["r08-3", "r08-3"]);
  });
});

describe("longestCommonRun", () => {
  it("同じ文字が続く最長の長さを、空白を除いて数える", () => {
    expect(longestCommonRun("あいう えおか", "xxあいうえおyy")).toBe(5);
    expect(longestCommonRun("abc", "xyz")).toBe(0);
    expect(longestCommonRun("", "abc")).toBe(0);
  });
});

describe("checkRules", () => {
  it("評価の言葉を見つける", () => {
    expect(checkRules("この改正には懸念があります")).toContain("懸念");
    expect(checkRules("効果が期待されます")).toContain("期待され");
    expect(checkRules("市は手続きを簡単にするとしています")).toBeNull();
  });
});

describe("classifyApiError", () => {
  const err = (status: number, type: string, message: string) =>
    Anthropic.APIError.generate(
      status,
      { type: "error", error: { type, message } },
      message,
      new Headers()
    );

  it("残高・認証・混雑は全体を止める", () => {
    for (const e of [
      err(
        400,
        "invalid_request_error",
        "Your credit balance is too low to access the Anthropic API."
      ),
      err(402, "billing_error", "billing"),
      err(401, "authentication_error", "invalid x-api-key"),
      err(403, "permission_error", "no"),
      err(429, "rate_limit_error", "slow down"),
      err(529, "overloaded_error", "overloaded"),
    ]) {
      expect(classifyApiError(e)).toBeInstanceOf(StopError);
    }
  });

  it("ほかの 400 は、その議案だけ飛ばす", () => {
    const e = classifyApiError(
      err(400, "invalid_request_error", "prompt is too long")
    );
    expect(e).not.toBeInstanceOf(StopError);
  });

  it("ID 連携の交換・トークンのファイルの失敗は全体を止める", () => {
    const wif = new Anthropic.AnthropicError("exchange failed");
    wif.name = "WorkloadIdentityError";
    expect(classifyApiError(wif)).toBeInstanceOf(StopError);
    const file = new Anthropic.AnthropicError(
      "Failed to read identity token file: ENOENT"
    );
    expect(classifyApiError(file)).toBeInstanceOf(StopError);
    expect(classifyApiError(new Error("other"))).not.toBeInstanceOf(StopError);
  });
});

describe("toContentFile", () => {
  it("サイトの形にし、title・summary を 1 行にそろえる", () => {
    const body = toContentFile({
      title: "見出し\nつづき",
      summary: "要約です。",
      content: "# 見出し\n\n本文",
    });
    const parsed = parseContentFile(body, "x.normal.md");
    expect(parsed.title).toBe("見出し つづき");
    expect(parsed.summary).toBe("要約です。");
  });

  it("テーマを渡したときだけ tags: の行を足し、読み直せる", () => {
    const level = { title: "題", summary: "要約", content: "本文" };
    expect(toContentFile(level)).not.toContain("tags:");
    const body = toContentFile(level, ["交通", "予算・税・料金"]);
    expect(body).toBe(
      "---\ntitle: 題\nsummary: 要約\ntags: 交通, 予算・税・料金\n---\n本文\n"
    );
    expect(parseContentFile(body, "x.normal.md").tags).toEqual([
      "交通",
      "予算・税・料金",
    ]);
  });

  it("始まる日を渡したときだけ tags: の後ろに starts: の行を足し、読み直せる", () => {
    const level = { title: "題", summary: "要約", content: "本文" };
    expect(toContentFile(level)).not.toContain("starts:");
    const body = toContentFile(
      level,
      ["交通"],
      [
        { date: "2027-01-01", what: "教員" },
        { date: "2027-04-01", what: "料金" },
      ]
    );
    expect(body).toBe(
      "---\ntitle: 題\nsummary: 要約\ntags: 交通\nstarts: 2027-01-01 教員 / 2027-04-01 料金\n---\n本文\n"
    );
    expect(parseContentFile(body, "x.normal.md").starts).toEqual([
      { date: "2027-01-01", what: "教員" },
      { date: "2027-04-01", what: "料金" },
    ]);
  });
});

describe("toContentFile の区", () => {
  it("区を渡したときだけ starts: の後ろに wards: の行を足し、読み直せる", () => {
    const level = { title: "題", summary: "要約", content: "本文" };
    expect(toContentFile(level)).not.toContain("wards:");
    const body = toContentFile(
      level,
      ["交通"],
      [{ date: "2027-04-01" }],
      ["西区", "中区"]
    );
    expect(body).toBe(
      "---\ntitle: 題\nsummary: 要約\ntags: 交通\nstarts: 2027-04-01\nwards: 西区, 中区\n---\n本文\n"
    );
    expect(parseContentFile(body, "x.normal.md").wards).toEqual([
      "西区",
      "中区",
    ]);
    // 始まる日が無くても書ける
    expect(
      parseContentFile(toContentFile(level, [], [], ["緑区"]), "x").wards
    ).toEqual(["緑区"]);
  });
});

describe("pickStarts", () => {
  it("形の違う日付を外し、同じ日付はまとめ、日付の順に並べる", () => {
    expect(
      pickStarts([
        { date: "2027-04-01", what: "料金" },
        { date: "令和9年1月1日", what: "x" },
        { date: "2027-04-01 予定", what: "x" },
        { date: "2027-01-01", what: "教員" },
        { date: "2027-04-01", what: "占用料" },
      ])
    ).toEqual({
      starts: [
        { date: "2027-01-01", what: "教員" },
        { date: "2027-04-01", what: "料金・占用料" },
      ],
      dropped: ["令和9年1月1日", "2027-04-01 予定"],
    });
  });

  it("何がが空なら書かない（議案の全部がその日から）", () => {
    expect(pickStarts([{ date: " 2027-04-01 ", what: " " }])).toEqual({
      starts: [{ date: "2027-04-01" }],
      dropped: [],
    });
    expect(pickStarts([{ date: "2027-04-01", what: "手数料" }])).toEqual({
      starts: [{ date: "2027-04-01", what: "手数料" }],
      dropped: [],
    });
    expect(pickStarts([])).toEqual({ starts: [], dropped: [] });
  });
});

describe("draftSchema・tagGuide", () => {
  const tags = [
    { name: "交通", emoji: "🚌", description: "バスなど" },
    { name: "福祉・医療", emoji: "🏥", description: "病院など" },
  ];
  it("テーマは一覧の名前だけを選べる形にする", () => {
    const schema = draftSchema(tags);
    expect(schema.required).toEqual([
      "normal",
      "hard",
      "tags",
      "starts",
      "wards",
      "note",
    ]);
    expect(schema.properties.tags).toEqual({
      type: "array",
      items: { type: "string", enum: ["交通", "福祉・医療"] },
    });
  });
  it("決まりに入れる一覧は「名前：説明」の行", () => {
    expect(tagGuide(tags)).toBe("- 交通：バスなど\n- 福祉・医療：病院など");
  });
});

describe("costOf", () => {
  it("Opus 5.5 の単価で数える", () => {
    const usd = costOf(
      {
        input: 1_000_000,
        output: 1_000_000,
        cacheWrite: 1_000_000,
        cacheRead: 1_000_000,
      },
      "claude-opus-5-5"
    );
    expect(usd).toBeCloseTo(4 + 20 + 5 + 0.2);
  });
});

describe("usageOf", () => {
  it("拒否で別モデルに回ったら、断ったモデルの分も足し、表に無いモデルは高い単価で数える", () => {
    const u = usageOf(
      {
        input_tokens: 0,
        output_tokens: 1000,
        iterations: [
          {
            type: "message",
            model: "claude-opus-5-5",
            input_tokens: 0,
            output_tokens: 1_000_000,
          },
          {
            type: "fallback_message",
            model: "claude-opus-4-8",
            input_tokens: 0,
            output_tokens: 1_000_000,
          },
          {
            type: "fallback_message",
            model: "claude-new-model",
            input_tokens: 0,
            output_tokens: 1_000_000,
          },
        ],
      },
      "claude-opus-5-5"
    );
    expect(u.output).toBe(3_000_000);
    expect(u.usd).toBeCloseTo(20 + 25 + 50);
  });

  it("iterations が無ければ top-level を主のモデルで数える", () => {
    const u = usageOf(
      { input_tokens: 1_000_000, output_tokens: 0 },
      "claude-opus-5-5"
    );
    expect(u.usd).toBeCloseTo(4);
  });
});

describe("finalText", () => {
  it("最後の切り替えより後の text だけを読む", () => {
    expect(
      finalText([
        { type: "text", text: '{"途中' },
        { type: "fallback" },
        { type: "thinking" },
        { type: "text", text: '{"a":1}' },
      ])
    ).toBe('{"a":1}');
    expect(
      finalText([
        { type: "text", text: "x" },
        { type: "text", text: "y" },
      ])
    ).toBe("xy");
  });
});

describe("periodStart / spentSince", () => {
  it("毎月 26 日 0 時（日本時間）から数える", () => {
    expect(
      periodStart(new Date("2026-12-14T00:00:00Z"), 26).toISOString()
    ).toBe("2026-11-25T15:00:00.000Z");
    expect(
      periodStart(new Date("2026-12-25T15:00:00Z"), 26).toISOString()
    ).toBe("2026-12-25T15:00:00.000Z");
    expect(
      periodStart(new Date("2027-01-10T00:00:00Z"), 26).toISOString()
    ).toBe("2026-12-25T15:00:00.000Z");
  });

  it("期間の始まり以降の費用だけを足す", () => {
    const state = {
      spend: [
        { at: "2026-11-20T00:00:00Z", usd: 5 },
        { at: "2026-11-30T00:00:00Z", usd: 2 },
        { at: "2026-12-10T00:00:00Z", usd: 1.5 },
      ],
      failures: {},
    };
    expect(spentSince(state, new Date("2026-11-25T15:00:00Z"))).toBeCloseTo(
      3.5
    );
  });
});

describe("safeLine", () => {
  it("メンションと改行を無害にする", () => {
    expect(safeLine("直した\n@someone へ")).toBe("直した ＠someone へ");
  });
});

describe("looksGarbled", () => {
  it("ふつうの議案の文字は化けていない", () => {
    const text =
      "令和７年度横浜市一般会計歳入歳出決算\n歳入 330,409,292,998円（△1,234円）\n第１条　この条例は、公布の日から施行する。";
    expect(readableRatio(text)).toBeGreaterThan(0.97);
    expect(looksGarbled(text)).toBe(false);
  });

  it("対応表の無いフォントの PDF の文字（字母・カンナダ文字など）は化けている", () => {
    // 令和8年第3回 決算市第2号の pdftotext の出だし
    const text =
      "ᅜẸ೺ᗣಖ㝤 ௧ ࿴ 㸵 ᖺ ᗘ ᶓ ὾ ᕷ ᅜ Ẹ ೺ ᗣ ಖ 㝤 ஦ ᴗ ㈝ ఍ ィ ṓ ධ ṓ ฟ Ỵ ⟬ 㸦෇㸧 㻝 ᅜẸ೺ᗣಖ㝤ᩱ";
    expect(readableRatio(text)).toBeLessThan(0.5);
    expect(looksGarbled(text)).toBe(true);
  });

  it("空の文字は化けている扱い", () => {
    expect(looksGarbled("   \n")).toBe(true);
  });

  it("ローマ数字・℃・互換漢字・部首・° などは、ふつうの文字として数える", () => {
    // 塚 U+FA10（互換漢字）・⽇ U+2F47（康熙部首）・Ⅲ・℃・°・★・𠮷
    const text = "戸\uFA10区 第Ⅲ期 ⽇程 25℃ 30° ★ 𠮷野家 ±5";
    expect(readableRatio(text)).toBe(1);
  });

  it("本文が読めても、化けたページが 1 枚あれば化けている扱い", () => {
    const good =
      "第１条　この条例は、公布の日から施行する。歳入 330,409,292,998円。歳出 304,907,181,565円。";
    const bad =
      "ᅜẸ೺ᗣಖ㝤 ௧ ࿴ 㸵 ᖺ ᗘ ᶓ ὾ ᕷ ᅜ Ẹ ೺ ᗣ ಖ 㝤 ஦ ᴗ ㈝ ఍ ィ ṓ ධ ṓ ฟ Ỵ ⟬ 㸦෇㸧";
    expect(looksGarbled(`${good}\f${good}\f${good}`)).toBe(false);
    expect(looksGarbled(`${good}\f${good}\f${bad}`)).toBe(true);
  });

  it("短いページ（表紙など）は割合を見ない", () => {
    const good =
      "第１条　この条例は、公布の日から施行する。歳入 330,409,292,998円。歳出 304,907,181,565円。";
    expect(looksGarbled(`ᅜẸ೺\f${good}`)).toBe(false);
  });
});

describe("materialOf", () => {
  const b = bill("r08-3", "決算市第2号");

  it("読める PDF は本文に文字を入れ、PDF は付けない", () => {
    const m = materialOf(b, "令和8年第3回定例会", {
      text: "歳入 330,409,292,998円",
      kind: "議案 PDF のテキスト",
    });
    expect(m.pdf).toBeUndefined();
    expect(m.text).toContain("歳入 330,409,292,998円");
  });

  it("化けた PDF は PDF を付け、「内容」の文は本文に入れない", () => {
    const m = materialOf(b, "令和8年第3回定例会", {
      text: "市の内容の文",
      kind: "議案 PDF（文字を取り出すと化けるので、PDF をそのまま添付）",
      pdf: "JVBERi0=",
    });
    expect(m.pdf).toBe("JVBERi0=");
    expect(m.text).not.toContain("市の内容の文");
    expect(m.text).toContain("ページの見た目から読んで");
  });
});

describe("buildRequest", () => {
  it("PDF が無ければ資料の文字と指示だけを送る", () => {
    const req = buildRequest("決まり", { text: "資料" }, "書いて");
    expect(req.messages[0].content).toEqual([
      { type: "text", text: "資料", cache_control: { type: "ephemeral" } },
      { type: "text", text: "書いて" },
    ]);
  });

  it("化けた PDF は資料の前に添付し、PDF ごとキャッシュする", () => {
    const req = buildRequest(
      "決まり",
      { text: "資料", pdf: "JVBERi0=" },
      "書いて"
    );
    expect(req.messages[0].content).toEqual([
      {
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: "JVBERi0=",
        },
        title: "議案 PDF",
      },
      { type: "text", text: "資料", cache_control: { type: "ephemeral" } },
      { type: "text", text: "書いて" },
    ]);
  });
});
