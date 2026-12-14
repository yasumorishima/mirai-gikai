import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { parseContentFile } from "./build-sync";
import {
  checkRules,
  classifyApiError,
  costOf,
  longestCommonRun,
  StopError,
  selectTargets,
  toContentFile,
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
