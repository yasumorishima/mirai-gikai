import { describe, expect, it } from "vitest";

import { formatDateJST, formatDateWithDots } from "./date";

describe("formatDateWithDots", () => {
  it("formats a date with dot separator without zero-padding", () => {
    expect(formatDateWithDots("2025-10-01")).toBe("2025.10.1");
  });

  it("formats single-digit month and day without padding", () => {
    expect(formatDateWithDots("2025-01-05")).toBe("2025.1.5");
  });

  it("formats double-digit month and day", () => {
    expect(formatDateWithDots("2025-12-31")).toBe("2025.12.31");
  });

  it("keeps the Japan date for midnight JST timestamps", () => {
    // 2026-12-03T15:00:00Z。UTC の日付で出すと 12.3 になってしまう
    expect(formatDateWithDots("2026-12-04T00:00:00+09:00")).toBe("2026.12.4");
  });
});

describe("formatDateJST", () => {
  it("formats a date in JST with slash separator and zero-padding", () => {
    expect(formatDateJST("2026-02-12T00:00:00+09:00")).toBe("2026/02/12");
  });

  it("converts UTC midnight to JST next day correctly", () => {
    // 2026-02-11T15:00:00Z = 2026-02-12T00:00:00+09:00
    expect(formatDateJST("2026-02-11T15:00:00Z")).toBe("2026/02/12");
  });

  it("zero-pads single-digit month and day", () => {
    expect(formatDateJST("2025-01-05T12:00:00+09:00")).toBe("2025/01/05");
  });
});
