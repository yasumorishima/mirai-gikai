import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseTags, pickTags, type Tag, tagLabel } from "./tags";

const tags: Tag[] = [
  { name: "交通", emoji: "🚌", description: "バスなど" },
  { name: "福祉・医療", emoji: "🏥", description: "病院など" },
  { name: "予算・税・料金", emoji: "💴", description: "予算など" },
];

describe("parseTags", () => {
  it("リポジトリの tags.json を読める（10 個・名前は重複なし・並びの番号は 1 から順）", async () => {
    const file = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../../../data/yokohama/tags.json"
    );
    const parsed = parseTags(JSON.parse(await readFile(file, "utf8")), file);
    expect(parsed).toHaveLength(10);
    // 並びはファイルの順（トップのテーマのボタンの順）
    expect(parsed.map((t) => t.featuredPriority)).toEqual(
      parsed.map((_, i) => i + 1)
    );
  });

  it("名前の重複・空・区切りの文字・形の違いを止める", () => {
    const ok = { name: "交通", emoji: "🚌", description: "x" };
    expect(() => parseTags([], "t")).toThrow(/空/);
    expect(() => parseTags([ok, ok], "t")).toThrow(/重複/);
    expect(() => parseTags([{ ...ok, name: " 交通" }], "t")).toThrow(/空白/);
    expect(() => parseTags([{ ...ok, name: "交通、バス" }], "t")).toThrow(
      /区切り/
    );
    expect(() =>
      parseTags([{ ...ok, name: "こども".normalize("NFD") }], "t")
    ).toThrow(/NFC/);
    expect(() => parseTags([{ ...ok, emoji: "" }], "t")).toThrow(/emoji/);
    expect(() => parseTags([{ ...ok, description: "" }], "t")).toThrow(
      /description/
    );
    expect(() => parseTags([{ ...ok, featuredPriority: 0 }], "t")).toThrow(
      /featuredPriority/
    );
    expect(parseTags([{ ...ok, featuredPriority: 2 }], "t")).toEqual([
      { ...ok, featuredPriority: 2 },
    ]);
  });
});

describe("tagLabel", () => {
  it("名前のうしろに絵文字を付ける", () => {
    expect(tagLabel(tags[1])).toBe("福祉・医療🏥");
  });
});

describe("pickTags", () => {
  it("一覧にあるものだけ・重複なし・2 つまでにそろえる", () => {
    expect(pickTags(["交通", "福祉・医療"], tags)).toEqual({
      picked: ["交通", "福祉・医療"],
      dropped: [],
    });
    expect(pickTags(["交通", "交通", "道路", "道路"], tags)).toEqual({
      picked: ["交通"],
      dropped: ["道路"],
    });
    expect(pickTags([" 交通 ", "福祉・医療", "予算・税・料金"], tags)).toEqual({
      picked: ["交通", "福祉・医療"],
      dropped: ["予算・税・料金"],
    });
    expect(pickTags([], tags)).toEqual({ picked: [], dropped: [] });
  });
});
