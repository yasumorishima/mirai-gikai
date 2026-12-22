import { describe, expect, it } from "vitest";
import { LANGUAGE_GUIDES } from "./language-guides";
import { parseReadings } from "./parse-readings";

describe("parseReadings", () => {
  it("ふりがなの付く所と付かない所に分ける", () => {
    expect(parseReadings("やさしい{日本語|にほんご}で{話|はな}す")).toEqual([
      { text: "やさしい" },
      { text: "日本語", reading: "にほんご" },
      { text: "で" },
      { text: "話", reading: "はな" },
      { text: "す" },
    ]);
  });

  it("印の無い文はそのまま、空の文は空", () => {
    expect(parseReadings("Hello")).toEqual([{ text: "Hello" }]);
    expect(parseReadings("")).toEqual([]);
  });
});

describe("やさしい日本語の案内", () => {
  it("どの漢字にもふりがなが付いていて、印の書き間違いが無い", () => {
    const guide = LANGUAGE_GUIDES.find((g) => g.lang === "ja");
    const plain = Object.entries(guide ?? {})
      .filter(([key]) => key !== "id" && key !== "lang")
      .flatMap(([, value]) => value)
      .flatMap((text) => parseReadings(text))
      .filter((part) => !part.reading)
      .map((part) => part.text)
      .join("");
    expect(plain).not.toBe("");
    expect(plain).not.toMatch(/[\p{Script=Han}{}|]/u);
  });
});
