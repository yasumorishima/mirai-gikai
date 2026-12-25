import { describe, expect, it } from "vitest";
import { buildThemeTrends } from "./theme-trends";

const bill = (id: string, ...tags: string[]) => ({
  id,
  council_session_id: "s",
  tags: tags.map((tag) => ({ id: tag })),
});

describe("buildThemeTrends", () => {
  it("どのテーマも同じ年の幅で、年ごとに数える", () => {
    const trends = buildThemeTrends(
      [bill("1", "a"), bill("2", "a", "b"), bill("3"), bill("4", "a")],
      [
        { id: "b", label: "交通" },
        { id: "a", label: "福祉・医療" },
        { id: "c", label: "無い" },
      ],
      { "1": 2020, "2": 2021, "3": 2022 }
    );
    expect(trends).toEqual([
      {
        id: "b",
        label: "交通",
        total: 1,
        years: [
          { year: 2020, count: 0 },
          { year: 2021, count: 1 },
          { year: 2022, count: 0 },
        ],
      },
      {
        id: "a",
        label: "福祉・医療",
        total: 2,
        years: [
          { year: 2020, count: 1 },
          { year: 2021, count: 1 },
          { year: 2022, count: 0 },
        ],
      },
    ]);
  });
});
