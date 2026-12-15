import { describe, expect, it } from "vitest";
import type { ThemePhoto } from "@/config/theme-photos";
import {
  getBillImage,
  getBillImageSeed,
  getThemePhoto,
  hashString,
} from "./theme-photo";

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
    expect(getThemePhoto([{ label: "交通🚌" }], 0, photos)?.src).toBe(
      "/b.webp"
    );
    expect(getThemePhoto([{ label: "交通" }], 0, photos)?.src).toBe("/b.webp");
  });

  it("テーマが 2 つあれば、議案のテーマの並びで先のテーマのものを返す", () => {
    expect(
      getThemePhoto([{ label: "交通" }, { label: "港・経済" }], 0, photos)?.src
    ).toBe("/b.webp");
    expect(
      getThemePhoto([{ label: "港・経済" }, { label: "交通" }], 0, photos)?.src
    ).toBe("/a.webp");
  });

  it("先のテーマに合うものが無ければ、次のテーマのもの", () => {
    expect(
      getThemePhoto([{ label: "福祉・医療" }, { label: "交通" }], 0, photos)
        ?.src
    ).toBe("/b.webp");
  });

  it("写真のあるテーマが無ければ null", () => {
    expect(getThemePhoto([{ label: "福祉・医療" }], 0, photos)).toBeNull();
    expect(getThemePhoto([], 0, photos)).toBeNull();
  });
});

describe("getThemePhoto（1 つのテーマに何枚かあるとき）", () => {
  const many: ThemePhoto[] = ["/c1.webp", "/c2.webp", "/c3.webp"].map(
    (src) => ({ kind: "illustration", theme: "交通", src, description: src })
  );

  it("seed が続いていれば、違う絵を順に出す（番号の続いた議案が並んでも同じ絵にならない）", () => {
    const srcs = [20, 21, 22, 23].map(
      (seed) => getThemePhoto([{ label: "交通" }], seed, many)?.src
    );
    expect(srcs).toEqual(["/c3.webp", "/c1.webp", "/c2.webp", "/c3.webp"]);
  });

  it("ほかのテーマの絵は選ばない", () => {
    for (const seed of [0, 1, 2]) {
      expect(
        getThemePhoto([{ label: "港・経済" }], seed, [...many, ...photos])?.src
      ).toBe("/a.webp");
    }
  });
});

describe("getBillImageSeed", () => {
  it("議案の番号の数を使う", () => {
    expect(getBillImageSeed({ id: "x", bill_number: "市第20号議案" })).toBe(20);
    expect(getBillImageSeed({ id: "x", bill_number: "請願第9号" })).toBe(9);
    expect(getBillImageSeed({ id: "x", bill_number: "市第21議案" })).toBe(21);
  });

  it("前に年度が付いていても、議案の番号を使う", () => {
    expect(
      getBillImageSeed({ id: "x", bill_number: "令和6年度請願第24号" })
    ).toBe(24);
  });

  it("番号が無ければ ID から作る（同じ ID なら同じ数）", () => {
    expect(getBillImageSeed({ id: "abc", bill_number: "" })).toBe(
      hashString("abc")
    );
    expect(getBillImageSeed({ id: "abc", bill_number: null })).toBe(
      hashString("abc")
    );
  });
});

describe("hashString", () => {
  it("同じ文字列なら同じ数・0 以上の整数", () => {
    expect(hashString("abc")).toBe(hashString("abc"));
    expect(hashString("abc")).not.toBe(hashString("abd"));
    expect(Number.isInteger(hashString("議案"))).toBe(true);
    expect(hashString("")).toBe(0);
    expect(hashString("x".repeat(1000))).toBeGreaterThanOrEqual(0);
  });
});

describe("getBillImage", () => {
  it("議案の写真があればそれを使い、代わりの文は議案の名前", () => {
    expect(
      getBillImage(
        {
          id: "bill-1",
          bill_number: "市第1号議案",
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
      {
        id: "bill-1",
        bill_number: "市第1号議案",
        thumbnail_url: null,
        name: "市第1号議案",
        tags: [{ label: "交通" }],
      },
      photos
    );
    expect(image?.src).toBe("/b.webp");
    expect(image?.alt).toBe("");
    expect(image?.themePhoto?.theme).toBe("交通");
  });

  it("どちらも無ければ null", () => {
    expect(
      getBillImage(
        {
          id: "bill-1",
          bill_number: "",
          thumbnail_url: null,
          name: "x",
          tags: [],
        },
        photos
      )
    ).toBeNull();
  });
});
