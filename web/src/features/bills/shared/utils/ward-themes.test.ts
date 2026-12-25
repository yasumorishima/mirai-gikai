import { describe, expect, it } from "vitest";
import { countThemes } from "./ward-themes";

const bill = (...ids: string[]) => ({ tags: ids.map((id) => ({ id })) });

describe("countThemes", () => {
  it("多い順に並べ、同じ数ならテーマの並びの順。無いテーマは出さない", () => {
    expect(
      countThemes(
        [bill("b"), bill("b", "c"), bill("a"), bill()],
        [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
          { id: "c", label: "C" },
          { id: "d", label: "D" },
        ]
      )
    ).toEqual([
      { id: "b", label: "B", count: 2 },
      { id: "a", label: "A", count: 1 },
      { id: "c", label: "C", count: 1 },
    ]);
  });
});
