import { describe, expect, it } from "vitest";
import {
  checkRules,
  isFatal,
  longestCommonRun,
  selectTargets,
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

describe("isFatal", () => {
  it("プランの上限・認証の問題は全体を止める", () => {
    expect(isFatal("Claude AI usage limit reached|1734000000")).toBe(true);
    expect(isFatal("Invalid API key · Please run /login")).toBe(true);
    expect(isFatal("OAuth token has expired")).toBe(true);
    expect(isFatal("API Error: 429 rate_limit_error")).toBe(true);
  });

  it("ほかの失敗は、その議案だけ飛ばす", () => {
    expect(isFatal("書けていない: data/yokohama/contents/x.md")).toBe(false);
    expect(isFatal("Reached max turns (40)")).toBe(false);
  });
});
