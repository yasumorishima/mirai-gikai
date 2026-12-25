import { describe, expect, it } from "vitest";
import type { CouncilSession } from "../types";
import { buildSessionOverview } from "./session-overview";

const session = (id: string, name: string, start: string) =>
  ({
    id,
    name,
    slug: id,
    start_date: start,
    end_date: null,
  }) as CouncilSession;

const tags = [
  { id: "a", label: "交通" },
  { id: "b", label: "福祉・医療" },
];
const bill = (council_session_id: string | null, ...ids: string[]) => ({
  council_session_id,
  tags: ids.map((id) => ({ id })),
});

describe("buildSessionOverview", () => {
  const sessions = [
    session("r08-1", "令和8年第1回定例会", "2026-01-27"),
    session("r07-4", "令和7年第4回定例会", "2025-11-01"),
    session("r07-3", "令和7年第3回定例会", "2025-09-01"),
    session("r09-1", "令和9年第1回定例会", "2027-01-27"),
  ];

  it("年ごとに、回の順で、数といちばん多いテーマを出す", () => {
    const years = buildSessionOverview(
      sessions,
      [
        bill("r08-1", "a"),
        bill("r07-4", "a", "b"),
        bill("r07-4", "b"),
        bill("r07-3"),
        bill(null, "a"),
      ],
      tags
    );
    expect(years.map((y) => [y.year, y.total])).toEqual([
      ["令和8年", 1],
      ["令和7年", 3],
    ]);
    expect(years[1].sessions.map((s) => [s.label, s.count, s.most])).toEqual([
      ["第3回", 1, null],
      ["第4回", 2, "「福祉・医療」の2件"],
    ]);
  });

  it("議案の無い回・年は出さない", () => {
    expect(buildSessionOverview(sessions, [], tags)).toEqual([]);
  });
});
