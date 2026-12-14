import { describe, expect, it } from "vitest";
import { isUuid } from "./is-uuid";

describe("isUuid", () => {
  it("UUID の形なら true（大文字も可）", () => {
    expect(isUuid("5e93e253-a4be-580e-82d5-24d2bb13d403")).toBe(true);
    expect(isUuid("5E93E253-A4BE-580E-82D5-24D2BB13D403")).toBe(true);
  });

  it("形が違えば false", () => {
    expect(isUuid("abc")).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid("5e93e253-a4be-580e-82d5-24d2bb13d40")).toBe(false);
    expect(isUuid(" 5e93e253-a4be-580e-82d5-24d2bb13d403")).toBe(false);
  });
});
