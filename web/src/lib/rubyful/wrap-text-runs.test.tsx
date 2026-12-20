import { isValidElement, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { wrapTextRuns } from "./wrap-text-runs";

const textOf = (node: unknown) =>
  (node as ReactElement<{ children: string }>).props.children;

describe("wrapTextRuns", () => {
  it("文字だけなら 1 つの span にまとめる", () => {
    const out = wrapTextRuns(["53", "件"]);
    expect(out).toHaveLength(1);
    expect(isValidElement(out[0]) && out[0].type).toBe("span");
    expect(textOf(out[0])).toBe("53件");
  });

  it("要素の前後の文字はそれぞれ span にし、要素はそのまま残す", () => {
    const icon = <i key="icon" />;
    const out = wrapTextRuns(["可決", icon, 3, "件"]);
    expect(out).toHaveLength(3);
    expect(textOf(out[0])).toBe("可決");
    expect(isValidElement(out[1]) && out[1].type).toBe("i");
    expect(textOf(out[2])).toBe("3件");
  });

  it("null や false は捨てる", () => {
    const out = wrapTextRuns([null, "了承", false]);
    expect(out).toHaveLength(1);
    expect(textOf(out[0])).toBe("了承");
  });
});
