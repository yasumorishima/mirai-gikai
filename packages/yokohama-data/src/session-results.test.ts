import { describe, expect, it } from "vitest";
import type { BillVote } from "./bill-votes";
import {
  buildSessionResult,
  buildSessionResultsFromRepo,
  normalizeResultLabel,
  readSessionResultsFile,
} from "./session-results";
import type { ScrapedBill, ScrapedSession } from "./types";

const bill = (billNumber: string, result: string | null): ScrapedBill => ({
  key: `r08-4:${billNumber}`,
  billNumber,
  name: billNumber,
  kind: "bill",
  submitter: "市長提出議案",
  submittedOn: "2026-11-20",
  billType: "一般議案",
  category: "その他",
  pdfUrl: null,
  result,
  resultDocUrl: null,
  amendments: [],
});

const session = (bills: ScrapedBill[]): ScrapedSession => ({
  slug: "r08-4",
  name: "令和8年第4回定例会",
  year: 2026,
  sourceUrl: "https://example.com/r08-4",
  bills,
});

const faction = (name: string, f: number, a: number) => ({
  abbr: name.slice(0, 1),
  name,
  for: f,
  against: a,
  absent: 0,
  excluded: 0,
});

const vote = (
  against: number,
  motion: BillVote["motion"] = "main"
): BillVote => ({
  motion,
  proposers: null,
  result: "原案可決",
  committeeReport: null,
  factions: [faction("甲", 30, 0), faction("乙", 0, against)],
  date: "2026-12-10",
  sourceUrl: "https://example.com/v.pdf",
});

describe("normalizeResultLabel", () => {
  it("書き方の揺れをそろえ、結果が無ければ結果待ち", () => {
    expect(normalizeResultLabel("附帯意見を付して可決")).toBe(
      "附帯意見を付し可決"
    );
    expect(normalizeResultLabel("認定")).toBe("認定");
    expect(normalizeResultLabel(null)).toBe("結果待ち");
    expect(normalizeResultLabel(" ")).toBe("結果待ち");
  });
});

describe("buildSessionResult", () => {
  it("結果の言葉ごとに数え、多い順（同じ数なら先に出た順）に並べる", () => {
    const r = buildSessionResult(
      session([
        bill("市第1号議案", "可決"),
        bill("請願第1号", "不採択"),
        bill("市第2号議案", "可決"),
        bill("決算市第1号", "認定"),
        bill("市第3号議案", null),
      ]),
      () => []
    );
    expect(r.total).toBe(5);
    expect(r.results).toEqual([
      { label: "可決", count: 2 },
      { label: "不採択", count: 1 },
      { label: "認定", count: 1 },
      { label: "結果待ち", count: 1 },
    ]);
    expect(r).toMatchObject({ voted: 0, split: 0 });
  });

  it("議案そのものの新しい採決で数え、この回で決まっていない議案は数えない", () => {
    const votes: Record<string, BillVote[]> = {
      市第1号議案: [vote(0), vote(9, "amendment")],
      市第2号議案: [vote(5)],
      // 継続して 2 度採決：前は反対あり、あとは全会一致
      請願第3号: [vote(4), vote(0)],
      // 次の回で採決した（この回は継続審査）
      請願第4号: [vote(3)],
    };
    const r = buildSessionResult(
      session([
        bill("市第1号議案", "可決"),
        bill("市第2号議案", "可決"),
        bill("請願第3号", "不採択"),
        bill("請願第4号", "継続審査"),
        bill("市報第1号", "了承"),
      ]),
      (b) => votes[b.billNumber] ?? []
    );
    expect(r.voted).toBe(3);
    expect(r.split).toBe(1);
  });
});

describe("data/yokohama/session-results.json", () => {
  it("会期と賛否のファイルと同じ（取り込んだら build-session-results で作り直す）", async () => {
    expect(await readSessionResultsFile()).toBe(
      await buildSessionResultsFromRepo()
    );
  });
});
