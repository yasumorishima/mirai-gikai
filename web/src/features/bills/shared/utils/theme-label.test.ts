import { describe, expect, it } from "vitest";
import { splitThemeLabel } from "./theme-label";

describe("splitThemeLabel", () => {
  it.each([
    ["子育て・教育👶", "子育て・教育", "👶"],
    ["防災・防犯☔", "防災・防犯", "☔"],
    ["まちづくり・道路🏗️", "まちづくり・道路", "🏗️"],
    ["港・経済⚓", "港・経済", "⚓"],
    ["市役所・市会のしくみ🏛️", "市役所・市会のしくみ", "🏛️"],
    ["予算・税・料金💴", "予算・税・料金", "💴"],
  ])("%s を文字と絵文字に分ける", (label, text, emoji) => {
    expect(splitThemeLabel(label)).toEqual({ text, emoji });
  });

  it("絵文字の前の空白は文字に含めない", () => {
    expect(splitThemeLabel("交通 🚌")).toEqual({ text: "交通", emoji: "🚌" });
  });

  it("結合した絵文字もひとまとまりで分ける", () => {
    expect(splitThemeLabel("家族👨‍👩‍👧")).toEqual({
      text: "家族",
      emoji: "👨‍👩‍👧",
    });
  });

  it("絵文字が無ければそのまま", () => {
    expect(splitThemeLabel("その他")).toEqual({ text: "その他", emoji: "" });
  });

  it("数字や記号で終わる名前は分けない", () => {
    expect(splitThemeLabel("令和8年")).toEqual({ text: "令和8年", emoji: "" });
    expect(splitThemeLabel("交通#")).toEqual({ text: "交通#", emoji: "" });
  });

  it("絵文字だけのときは文字として残す", () => {
    expect(splitThemeLabel("👶")).toEqual({ text: "👶", emoji: "" });
  });
});
