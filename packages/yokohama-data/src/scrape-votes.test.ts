import { describe, expect, it } from "vitest";
import { mergeVoteFile } from "./scrape-votes";
import type { VoteFile } from "./types";

const vote = (billNumber: string, date: string, sourceUrl: string) => ({
  billNumber,
  motion: "main" as const,
  proposers: null,
  result: "原案可決",
  committeeReport: null,
  factions: [],
  date,
  sourceUrl,
});

describe("mergeVoteFile", () => {
  it("新しい PDF の行を足し、議決の日の順に並べる", () => {
    const prev: VoteFile = {
      slug: "r08-4",
      sources: [{ date: "2026-12-04", url: "b.pdf" }],
      votes: [vote("市第48号議案", "2026-12-04", "b.pdf")],
    };
    const next = mergeVoteFile(prev, { date: "2026-11-30", url: "a.pdf" }, [
      vote("市第46号議案", "2026-11-30", "a.pdf"),
    ]);
    expect(next.sources.map((s) => s.url)).toEqual(["a.pdf", "b.pdf"]);
    expect(next.votes.map((v) => v.billNumber)).toEqual([
      "市第46号議案",
      "市第48号議案",
    ]);
  });

  it("議決の日が同じ PDF は URL の順に並べる", () => {
    const prev: VoteFile = {
      slug: "r02-3",
      sources: [{ date: "2020-09-16", url: "0135.pdf" }],
      votes: [],
    };
    const next = mergeVoteFile(
      prev,
      { date: "2020-09-16", url: "0134.pdf" },
      []
    );
    expect(next.sources.map((s) => s.url)).toEqual(["0134.pdf", "0135.pdf"]);
  });

  it("同じ PDF を読み直したときは前の行を置き換える", () => {
    const prev: VoteFile = {
      slug: "r08-4",
      sources: [{ date: "2026-12-04", url: "b.pdf" }],
      votes: [vote("市第48号議案", "2026-12-04", "b.pdf")],
    };
    const next = mergeVoteFile(prev, { date: "2026-12-04", url: "b.pdf" }, [
      vote("市第49号議案", "2026-12-04", "b.pdf"),
    ]);
    expect(next.sources).toHaveLength(1);
    expect(next.votes.map((v) => v.billNumber)).toEqual(["市第49号議案"]);
  });
});
