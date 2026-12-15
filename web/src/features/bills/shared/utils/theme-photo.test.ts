import { describe, expect, it } from "vitest";
import type { ThemePhoto } from "@/config/theme-photos";
import { getBillImage, getThemePhoto } from "./theme-photo";

const photos: ThemePhoto[] = [
  {
    kind: "photo",
    source: "nishi",
    theme: "港・経済",
    src: "/a.webp",
    originalTitle: "a",
    pageUrl: "https://example.com/a",
    description: "a",
  },
  {
    kind: "photo",
    source: "nishi",
    theme: "交通",
    src: "/b.webp",
    originalTitle: "b",
    pageUrl: "https://example.com/b",
    description: "b",
  },
];

describe("getThemePhoto", () => {
  it("テーマに合う写真を返す（DB の名前は絵文字付き）", () => {
    expect(getThemePhoto([{ label: "交通🚌" }], photos)?.src).toBe("/b.webp");
    expect(getThemePhoto([{ label: "交通" }], photos)?.src).toBe("/b.webp");
  });

  it("テーマが 2 つあれば、議案のテーマの並びで先のテーマのものを返す", () => {
    expect(
      getThemePhoto([{ label: "交通" }, { label: "港・経済" }], photos)?.src
    ).toBe("/b.webp");
    expect(
      getThemePhoto([{ label: "港・経済" }, { label: "交通" }], photos)?.src
    ).toBe("/a.webp");
  });

  it("先のテーマに合うものが無ければ、次のテーマのもの", () => {
    expect(
      getThemePhoto([{ label: "福祉・医療" }, { label: "交通" }], photos)?.src
    ).toBe("/b.webp");
  });

  it("写真のあるテーマが無ければ null", () => {
    expect(getThemePhoto([{ label: "福祉・医療" }], photos)).toBeNull();
    expect(getThemePhoto([], photos)).toBeNull();
  });
});

describe("getBillImage", () => {
  it("議案の写真があればそれを使い、代わりの文は議案の名前", () => {
    expect(
      getBillImage(
        {
          thumbnail_url: "/x.jpg",
          name: "市第1号議案",
          tags: [{ label: "交通" }],
        },
        photos
      )
    ).toEqual({ src: "/x.jpg", alt: "市第1号議案", themePhoto: null });
  });

  it("議案の写真が無ければテーマの写真で、代わりの文は空（飾り）", () => {
    const image = getBillImage(
      { thumbnail_url: null, name: "市第1号議案", tags: [{ label: "交通" }] },
      photos
    );
    expect(image?.src).toBe("/b.webp");
    expect(image?.alt).toBe("");
    expect(image?.themePhoto?.theme).toBe("交通");
  });

  it("どちらも無ければ null", () => {
    expect(
      getBillImage({ thumbnail_url: null, name: "x", tags: [] }, photos)
    ).toBeNull();
  });
});
