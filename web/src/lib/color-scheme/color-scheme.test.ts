import { describe, expect, it } from "vitest";
import {
  COLOR_SCHEME_INIT_SCRIPT,
  COLOR_SCHEME_STORAGE_KEY,
  parseColorScheme,
} from "./color-scheme";

describe("parseColorScheme", () => {
  it("returns dark only for the stored value dark", () => {
    expect(parseColorScheme("dark")).toBe("dark");
  });

  it("falls back to light for empty or unknown values", () => {
    expect(parseColorScheme(null)).toBe("light");
    expect(parseColorScheme(undefined)).toBe("light");
    expect(parseColorScheme("")).toBe("light");
    expect(parseColorScheme("system")).toBe("light");
  });
});

describe("COLOR_SCHEME_INIT_SCRIPT", () => {
  it("reads the same storage key as the toggle", () => {
    expect(COLOR_SCHEME_INIT_SCRIPT).toContain(
      JSON.stringify(COLOR_SCHEME_STORAGE_KEY)
    );
  });

  it("adds the dark class only when dark is stored", () => {
    const run = (stored: string | null) => {
      const classes = new Set<string>();
      const style: { colorScheme?: string } = {};
      const document = {
        documentElement: {
          classList: { add: (c: string) => classes.add(c) },
          style,
        },
      };
      const localStorage = { getItem: () => stored };
      new Function("document", "localStorage", COLOR_SCHEME_INIT_SCRIPT)(
        document,
        localStorage
      );
      return { dark: classes.has("dark"), colorScheme: style.colorScheme };
    };
    expect(run("dark")).toEqual({ dark: true, colorScheme: "dark" });
    expect(run("light")).toEqual({ dark: false, colorScheme: undefined });
    expect(run(null)).toEqual({ dark: false, colorScheme: undefined });
  });

  it("does not throw when storage is unavailable", () => {
    const localStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() =>
      new Function("document", "localStorage", COLOR_SCHEME_INIT_SCRIPT)(
        {},
        localStorage
      )
    ).not.toThrow();
  });
});
