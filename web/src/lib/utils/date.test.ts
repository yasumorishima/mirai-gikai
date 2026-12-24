import { describe, expect, it } from "vitest";

import { formatDateJa } from "./date";

describe("formatDateJa", () => {
  it("年月日の形にし、0 を付けない", () => {
    expect(formatDateJa("2025-01-05T12:00:00+09:00")).toBe("2025年1月5日");
    expect(formatDateJa("2025-12-31")).toBe("2025年12月31日");
  });

  it("UTC で前の日になる時刻も、日本の日付にする", () => {
    expect(formatDateJa("2026-12-04T00:00:00+09:00")).toBe("2026年12月4日");
    expect(formatDateJa("2026-02-11T15:00:00Z")).toBe("2026年2月12日");
  });
});
