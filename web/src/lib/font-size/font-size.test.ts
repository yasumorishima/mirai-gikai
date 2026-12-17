import { describe, expect, it } from "vitest";
import {
  FONT_SIZE_INIT_SCRIPT,
  FONT_SIZE_STORAGE_KEY,
  fontSizeButtonLabel,
  parseFontSize,
} from "./font-size";

describe("parseFontSize", () => {
  it("large だけを大きくとし、ほかは標準", () => {
    expect(parseFontSize("large")).toBe("large");
    expect(parseFontSize("normal")).toBe("normal");
    expect(parseFontSize(null)).toBe("normal");
    expect(parseFontSize(undefined)).toBe("normal");
    expect(parseFontSize("LARGE")).toBe("normal");
  });
});

describe("FONT_SIZE_INIT_SCRIPT", () => {
  it("保存の名前で読み、large のときだけ html に印を付ける", () => {
    const dataset: Record<string, string> = {};
    const run = (stored: string | null) => {
      for (const k of Object.keys(dataset)) delete dataset[k];
      new Function("localStorage", "document", FONT_SIZE_INIT_SCRIPT)(
        {
          getItem: (k: string) => (k === FONT_SIZE_STORAGE_KEY ? stored : null),
        },
        { documentElement: { dataset } }
      );
      return { ...dataset };
    };
    expect(run("large")).toEqual({ fontSize: "large" });
    expect(run("normal")).toEqual({});
    expect(run(null)).toEqual({});
  });

  it("localStorage が読めなくても止まらない", () => {
    expect(() =>
      new Function("localStorage", "document", FONT_SIZE_INIT_SCRIPT)(
        {
          getItem: () => {
            throw new Error("blocked");
          },
        },
        { documentElement: { dataset: {} } }
      )
    ).not.toThrow();
  });
});

describe("fontSizeButtonLabel", () => {
  it.each([
    ["normal", "大きく", "文字を大きくする"],
    ["large", "標準", "文字を標準に戻す"],
  ] as const)("%s のときは「%s」を見せ、「%s」と読む", (size, visible, name) => {
    const label = fontSizeButtonLabel(size);
    expect(label.visible).toBe(visible);
    expect(label.before + label.visible + label.after).toBe(name);
  });
});
