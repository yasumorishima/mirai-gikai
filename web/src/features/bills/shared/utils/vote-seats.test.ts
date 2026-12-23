import { describe, expect, it } from "vitest";
import billVotes from "../../../../../../data/yokohama/bill-votes.json";
import type { BillVote, FactionVote } from "../types/bill-vote";
import {
  arcPoints,
  drawArc,
  drawRow,
  factionSeats,
  factionSizeLabel,
  seatCounts,
} from "./vote-seats";

const faction = (over: Partial<FactionVote>): FactionVote => ({
  abbr: "A",
  name: "A会",
  for: 0,
  against: 0,
  absent: 0,
  excluded: 0,
  ...over,
});

const vote = (over: Partial<BillVote> = {}): BillVote => ({
  motion: "main",
  proposers: null,
  result: "原案可決",
  committeeReport: "原案可決",
  factions: [
    faction({ for: 60, absent: 1 }),
    faction({ for: 2, against: 20, excluded: 1 }),
  ],
  date: "2026-12-15",
  sourceUrl: "https://example.com",
  ...over,
});

const marksIn = (d: string) => d.split("M").length - 1;

describe("seatCounts", () => {
  it("賛成・反対・投票していない の人数を出す", () => {
    expect(seatCounts(vote()).map((c) => [c.label, c.count])).toEqual([
      ["賛成", 62],
      ["反対", 20],
      ["投票していない（欠席など）", 2],
    ]);
  });

  it("0 人の欄は出さない", () => {
    const counts = seatCounts(vote({ factions: [faction({ for: 3 })] }));
    expect(counts.map((c) => c.kind)).toEqual(["for"]);
  });

  it("委員会の「不採択」への賛否なら、何への賛成かを書く", () => {
    const counts = seatCounts(
      vote({ result: "不採択", committeeReport: "不採択" })
    );
    expect(counts[0].label).toBe("「不採択」に賛成");
    expect(counts[1].label).toBe("「不採択」に反対");
  });
});

describe("seatCounts（委員会の報告と動議）", () => {
  it("「否決」の報告への賛否なら、何への賛成かを書く", () => {
    const counts = seatCounts(
      vote({ result: "否決", committeeReport: "否決" })
    );
    expect(counts[0].label).toBe("「否決」に賛成");
  });

  it("動議はそのままの賛成・反対", () => {
    const counts = seatCounts(
      vote({ motion: "amendment", result: "否決", committeeReport: "否決" })
    );
    expect(counts[0].label).toBe("賛成");
  });
});

describe("factionSizeLabel", () => {
  it("投票していない人がいるときだけ、その人数を書く", () => {
    expect(factionSizeLabel(faction({ for: 33, absent: 1 }))).toBe(
      "34人（うち投票していない1人）"
    );
    expect(factionSizeLabel(faction({ for: 1, against: 1 }))).toBe("2人");
  });
});

describe("実際の賛否のデータ", () => {
  it("どの採決も、印の数が会派の人数の合計と同じ", () => {
    for (const v of Object.values(
      billVotes as Record<string, BillVote[]>
    ).flat()) {
      const { marks, count } = drawArc(v);
      const total = v.factions.reduce((n, f) => n + factionSeats(f).length, 0);
      expect(count).toBe(total);
      expect(marksIn(marks.for + marks.against + marks.none)).toBe(total);
    }
  });

  it("同じ日の採決では、会派の人数が変わらない（欠席の読み落としを見つける）", () => {
    const sizes = new Map<string, Set<number>>();
    for (const v of Object.values(
      billVotes as Record<string, BillVote[]>
    ).flat()) {
      v.factions.forEach((f, i) => {
        const key = `${v.date} ${i} ${f.name}`;
        const set = sizes.get(key) ?? new Set();
        sizes.set(key, set.add(factionSeats(f).length));
      });
    }
    const changed = [...sizes].filter(([, s]) => s.size > 1).map(([k]) => k);
    expect(changed).toEqual([]);
  });
});

describe("factionSeats", () => {
  it("賛成・反対・投票していない の順に 1 人ずつ並べる", () => {
    expect(
      factionSeats(faction({ for: 1, against: 1, absent: 1, excluded: 1 }))
    ).toEqual(["for", "against", "none", "none"]);
  });
});

describe("arcPoints", () => {
  it.each([1, 4, 82, 85, 86])("%i 人ちょうどを重ならずに並べる", (total) => {
    const points = arcPoints(total);
    expect(points).toHaveLength(total);
    points.forEach((a, i) => {
      for (const b of points.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(7);
      }
    });
  });
});

describe("drawArc", () => {
  it("人数と同じ数の印を、賛成は左・反対は右に置く", () => {
    const { marks } = drawArc(vote());
    expect(marksIn(marks.for)).toBe(62);
    expect(marksIn(marks.against)).toBe(20);
    expect(marksIn(marks.none)).toBe(2);
    expect(marks.for).toMatch(/^M-/);
    expect(marks.against).not.toContain("M-");
  });
});

describe("drawRow", () => {
  it("17 人をこえたら折り返す", () => {
    expect(drawRow(faction({ for: 17 })).viewBox).toBe("0 0 170 10");
    expect(drawRow(faction({ for: 18 })).viewBox).toBe("0 0 170 20");
    expect(drawRow(faction({ against: 1 })).viewBox).toBe("0 0 10 10");
  });
});
