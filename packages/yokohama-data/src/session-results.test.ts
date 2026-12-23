import { describe, expect, it } from "vitest";
import type { BillVote } from "./bill-votes";
import { uuidV5 } from "./build-sync";
import {
  buildSessionResult,
  buildSessionResults,
  buildSessionResultsFromRepo,
  normalizeResultLabel,
  readSessionResultsFile,
} from "./session-results";
import type { ScrapedBill, ScrapedSession } from "./types";

const bill = (
  billNumber: string,
  result: string | null,
  slug = "r08-4",
  extra: Partial<ScrapedBill> = {}
): ScrapedBill => ({
  key: `${slug}:${billNumber}`,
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
  ...extra,
});

const idOf = (b: ScrapedBill) => b.billNumber;

const session = (slug: string, bills: ScrapedBill[]): ScrapedSession => ({
  slug,
  name: slug,
  year: 2021,
  sourceUrl: `https://example.com/${slug}`,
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
  motion: BillVote["motion"] = "main",
  date = "2026-12-10"
): BillVote => ({
  motion,
  proposers: null,
  result: "原案可決",
  committeeReport: null,
  factions: [faction("甲", 30, 0), faction("乙", 0, against)],
  date,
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
      [
        bill("市第1号議案", "可決"),
        bill("請願第1号", "不採択"),
        bill("市第2号議案", "可決"),
        bill("決算市第1号", "認定"),
        bill("市第3号議案", null),
      ],
      () => [],
      idOf
    );
    expect(r.total).toBe(5);
    expect(r.results).toEqual([
      {
        label: "可決",
        count: 2,
        split: 0,
        bills: ["市第1号議案", "市第2号議案"],
      },
      { label: "不採択", count: 1, split: 0, bills: ["請願第1号"] },
      { label: "認定", count: 1, split: 0, bills: ["決算市第1号"] },
      { label: "結果待ち", count: 1, split: 0, bills: ["市第3号議案"] },
    ]);
    expect(r).toMatchObject({ voted: 0, split: 0 });
  });

  it("議案そのものの新しい採決で数え、この回で決まっていない議案は数えない", () => {
    const votes: Record<string, BillVote[]> = {
      市第1号議案: [vote(0), vote(9, "amendment")],
      市第2号議案: [vote(5)],
      // 継続して 2 度採決：前は反対あり、あとは全会一致
      請願第3号: [vote(4, "main", "2026-12-01"), vote(0, "main", "2026-12-10")],
      // 次の回で採決した（この回は継続審査）
      請願第4号: [vote(3)],
    };
    const r = buildSessionResult(
      [
        bill("市第1号議案", "可決"),
        bill("市第2号議案", "可決"),
        bill("請願第3号", "不採択"),
        bill("請願第4号", "継続審査"),
        bill("市報第1号", "了承"),
      ],
      (b) => votes[b.billNumber] ?? [],
      idOf
    );
    expect(r.voted).toBe(3);
    expect(r.split).toBe(1);
    expect(r.results.map((x) => [x.label, x.split])).toEqual([
      ["可決", 1],
      ["不採択", 0],
      ["継続審査", 0],
      ["了承", 0],
    ]);
  });
});

describe("buildSessionResults", () => {
  it("前の回から継続した議案は、元の回の議案として最後の結果で数える（サイトの行と同じ）", () => {
    const r = buildSessionResults(
      [
        session("r03-3", [
          bill("請願第8号", "継続審査", "r03-3", {
            submittedOn: "2021-09-01",
          }),
        ]),
        session("r03-4", [
          bill("請願第8号", "不採択", "r03-4", {
            submitter: "前の会期からの継続",
            submittedOn: "2021-11-30",
          }),
          bill("市第1号議案", "可決", "r03-4", { submittedOn: "2021-11-30" }),
        ]),
      ],
      []
    );
    expect(r["r03-3"]).toMatchObject({
      total: 1,
      results: [
        { label: "不採択", count: 1, bills: [uuidV5("bill:r03-3:請願第8号")] },
      ],
    });
    expect(r["r03-4"]).toMatchObject({
      total: 1,
      results: [
        { label: "可決", count: 1, bills: [uuidV5("bill:r03-4:市第1号議案")] },
      ],
    });
  });
});

describe("data/yokohama/session-results.json", () => {
  it("会期と賛否のファイルと同じ（取り込んだら build-session-results で作り直す）", async () => {
    expect(await readSessionResultsFile()).toBe(
      await buildSessionResultsFromRepo()
    );
  });
});
