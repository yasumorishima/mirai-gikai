import { describe, expect, it } from "vitest";
import { isRowNotFound } from "./is-row-not-found";

describe("isRowNotFound", () => {
  it("行が無いとき（PGRST116）は true", () => {
    expect(isRowNotFound({ code: "PGRST116" })).toBe(true);
  });

  it("ほかのエラー（通信の失敗など）は false", () => {
    expect(isRowNotFound({ code: "PGRST301" })).toBe(false);
    expect(isRowNotFound({})).toBe(false);
  });

  it("エラーが無いときは false", () => {
    expect(isRowNotFound(null)).toBe(false);
  });
});
