import { describe, expect, it } from "vitest";
import {
  COLOR_SCHEME_INIT_SCRIPT,
  COLOR_SCHEME_STORAGE_KEY,
  PRINT_SCRIPT,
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

describe("PRINT_SCRIPT", () => {
  const setup = (dark: boolean) => {
    const classes = new Set<string>(dark ? ["dark"] : []);
    const html = {
      classList: {
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
        contains: (c: string) => classes.has(c),
      },
      style: { colorScheme: dark ? "dark" : "" },
      dataset: {} as Record<string, string>,
    };
    const handlers: Record<string, () => void> = {};
    const window = {
      addEventListener: (name: string, fn: () => void) => {
        handlers[name] = fn;
      },
    };
    const details = [
      { open: false, dataset: {} as Record<string, string> },
      { open: true, dataset: {} as Record<string, string> },
    ];
    new Function("window", "document", PRINT_SCRIPT)(window, {
      documentElement: html,
      querySelectorAll: (selector: string) =>
        selector === "details:not([open])"
          ? details.filter((d) => !d.open)
          : details.filter((d) => d.dataset.printOpened),
    });
    return { classes, html, handlers, details };
  };

  it("刷るあいだだけダークを外し、刷り終わったら戻す", () => {
    const { classes, html, handlers } = setup(true);
    handlers.beforeprint();
    expect(classes.has("dark")).toBe(false);
    expect(html.style.colorScheme).toBe("light");
    handlers.afterprint();
    expect(classes.has("dark")).toBe(true);
    expect(html.style.colorScheme).toBe("dark");
  });

  it("刷るあいだだけ閉じている欄を開き、もとから開いていた欄はそのままにする", () => {
    const { details, handlers } = setup(false);
    handlers.beforeprint();
    expect(details.map((d) => d.open)).toEqual([true, true]);
    handlers.afterprint();
    expect(details.map((d) => d.open)).toEqual([false, true]);
  });

  it("ライトのときは何も変えない", () => {
    const { classes, handlers } = setup(false);
    handlers.beforeprint();
    handlers.afterprint();
    expect(classes.has("dark")).toBe(false);
  });
});
