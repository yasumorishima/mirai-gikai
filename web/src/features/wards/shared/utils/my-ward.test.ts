import { describe, expect, it } from "vitest";
import { parseMyWard } from "./my-ward";

describe("parseMyWard", () => {
  it("区の名前だけを受け付ける", () => {
    const wards = ["中区", "南区"];
    expect(parseMyWard("南区", wards)).toBe("南区");
    expect(parseMyWard("港南区", wards)).toBeUndefined();
    expect(parseMyWard("", wards)).toBeUndefined();
    expect(parseMyWard(null, wards)).toBeUndefined();
  });
});
