import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getThemePhoto } from "@/features/bills/shared/utils/theme-photo";
import { THEME_PHOTOS } from "./theme-photos";

const webRoot = path.resolve(__dirname, "../..");
const tags = JSON.parse(
  readFileSync(path.resolve(webRoot, "../data/yokohama/tags.json"), "utf8")
) as { name: string; emoji: string }[];
const tagNames = tags.map((t) => t.name);
/** DB に入るテーマの名前（yokohama-data の tagLabel と同じ「名前＋絵文字」） */
const tagLabels = tags.map((t) => `${t.name}${t.emoji}`);

describe("THEME_PHOTOS", () => {
  it("テーマの名前は tags.json にあるもの（名前が変わったら写真が出なくなるので気づけるように）", () => {
    for (const photo of THEME_PHOTOS) {
      expect(tagNames).toContain(photo.theme);
    }
  });

  it("写真のファイルが public にある", () => {
    for (const photo of THEME_PHOTOS) {
      expect(existsSync(path.join(webRoot, "public", photo.src))).toBe(true);
    }
  });

  it("DB のテーマの名前（絵文字付き）で、そのテーマの写真が選ばれる", () => {
    for (const photo of THEME_PHOTOS) {
      const label = tagLabels[tagNames.indexOf(photo.theme)];
      expect(getThemePhoto([{ label }])?.src).toBe(photo.src);
    }
  });

  it("写真の無いテーマには写真が出ない（名前の先頭が別のテーマと重ならない）", () => {
    const withPhoto = new Set(THEME_PHOTOS.map((p) => p.theme));
    tags
      .filter((t) => !withPhoto.has(t.name))
      .forEach((t) => {
        expect(getThemePhoto([{ label: `${t.name}${t.emoji}` }])).toBeNull();
      });
  });

  it("1 つのテーマに写真は 1 枚", () => {
    const themes = THEME_PHOTOS.map((p) => p.theme);
    expect(new Set(themes).size).toBe(themes.length);
  });
});
