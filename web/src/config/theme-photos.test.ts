import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getThemePhoto } from "@/features/bills/shared/utils/theme-photo";
import { BILL_KIND_IMAGES } from "./bill-kind-images";
import { THEME_PHOTOS } from "./theme-photos";

const webRoot = path.resolve(__dirname, "../..");
const tags = JSON.parse(
  readFileSync(path.resolve(webRoot, "../data/yokohama/tags.json"), "utf8")
) as { name: string; emoji: string }[];
const tagNames = tags.map((t) => t.name);
/** DB に入るテーマの名前（yokohama-data の tagLabel と同じ「名前＋絵文字」） */
const tagLabels = tags.map((t) => `${t.name}${t.emoji}`);

describe("THEME_PHOTOS", () => {
  it("テーマの名前は tags.json にあるもの（名前が変わったら絵が出なくなるので気づけるように）", () => {
    for (const photo of THEME_PHOTOS) {
      expect(tagNames).toContain(photo.theme);
    }
  });

  it("絵のファイルが public にある", () => {
    for (const photo of THEME_PHOTOS) {
      expect(existsSync(path.join(webRoot, "public", photo.src))).toBe(true);
    }
  });

  it("DB のテーマの名前（絵文字付き）で、そのテーマの絵が選ばれる", () => {
    for (const [i, label] of tagLabels.entries()) {
      expect(getThemePhoto([{ label }])?.theme).toBe(tagNames[i]);
    }
  });

  it("テーマの名前が別のテーマの名前で始まらない（名前で始まるかで比べているので）", () => {
    for (const a of tagNames) {
      for (const b of tagNames) {
        if (a !== b) expect(a.startsWith(b)).toBe(false);
      }
    }
  });

  it("どのテーマにも絵がある", () => {
    const withImage = new Set(THEME_PHOTOS.map((p) => p.theme));
    expect(tagNames.filter((n) => !withImage.has(n))).toEqual([]);
  });

  it("どのテーマにも 1 枚だけ（テーマの中で絵を回すと、議案と合わない絵が出るので）", () => {
    for (const name of tagNames) {
      expect(THEME_PHOTOS.filter((p) => p.theme === name)).toHaveLength(1);
    }
  });

  it("同じファイルを 2 回使っていない", () => {
    const srcs = THEME_PHOTOS.map((p) => p.src);
    expect(new Set(srcs).size).toBe(srcs.length);
  });
});

describe("BILL_KIND_IMAGES", () => {
  it("絵のファイルが public にあり、kind が鍵と同じ", () => {
    for (const [kind, image] of Object.entries(BILL_KIND_IMAGES)) {
      expect(image.kind).toBe(kind);
      expect(existsSync(path.join(webRoot, "public", image.src))).toBe(true);
    }
  });

  it("予算のほかは、テーマの絵と同じファイルを使わない（種類とテーマを見分けられるように）", () => {
    const themeSrcs = new Set(THEME_PHOTOS.map((p) => p.src));
    const shared = Object.values(BILL_KIND_IMAGES)
      .filter((k) => themeSrcs.has(k.src))
      .map((k) => k.kind);
    expect(shared).toEqual(["budget"]);
  });
});
