import { describe, expect, it } from "vitest";
import { EARLY_LEVEL_ATTR, EARLY_LEVEL_INIT_SCRIPT } from "./early-level";

/** スクリプトを、にせの document で動かし、html に付いた印を返す */
function run(cookie: string): string | undefined {
  const attrs: Record<string, string> = {};
  new Function("document", EARLY_LEVEL_INIT_SCRIPT)({
    cookie,
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attrs[name] = value;
      },
    },
  });
  return attrs[EARLY_LEVEL_ATTR];
}

describe("EARLY_LEVEL_INIT_SCRIPT", () => {
  it("「詳しく」の人にだけ印を付ける", () => {
    expect(run("bill_difficulty_view=hard")).toBe("hard");
    expect(run("a=1; bill_difficulty_view=hard; b=2")).toBe("hard");
  });

  it("ふつうの人・似た名前の cookie・cookie 無しでは付けない", () => {
    expect(run("bill_difficulty_view=normal")).toBeUndefined();
    expect(run("x_bill_difficulty_view=hard")).toBeUndefined();
    expect(run("bill_difficulty_view=harder")).toBeUndefined();
    expect(run("")).toBeUndefined();
  });
});
