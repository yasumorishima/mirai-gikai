import { describe, expect, it } from "vitest";
import { BILL_KIND_IMAGES } from "@/config/bill-kind-images";
import type { ThemePhoto } from "@/config/theme-photos";
import { getBillImage, getBillImageLabel, getThemePhoto } from "./theme-photo";

const photos: ThemePhoto[] = [
  { theme: "港・経済", src: "/a.webp", description: "a" },
  { theme: "交通", src: "/b.webp", description: "b" },
];

describe("getThemePhoto", () => {
  it("テーマに合う絵を返す（DB の名前は絵文字付き）", () => {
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

  it("絵のあるテーマが無ければ null", () => {
    expect(getThemePhoto([{ label: "福祉・医療" }], photos)).toBeNull();
    expect(getThemePhoto([], photos)).toBeNull();
  });
});

describe("getBillImage", () => {
  const base = {
    bill_number: "市第1号議案",
    thumbnail_url: null,
    tags: [{ label: "交通" }],
  };

  it("議案の写真があればそれを使い、代わりの文は議案の名前", () => {
    expect(
      getBillImage(
        { ...base, thumbnail_url: "/x.jpg", name: "市営バスの契約の締結" },
        photos
      )
    ).toEqual({
      src: "/x.jpg",
      alt: "市営バスの契約の締結",
      kindImage: null,
      themePhoto: null,
    });
  });

  it("写真が無ければ、テーマより先に種別の絵（代わりの文は空）", () => {
    expect(
      getBillImage({ ...base, name: "市営バス車両の購入契約の締結" }, photos)
    ).toEqual({
      src: BILL_KIND_IMAGES.contract.src,
      alt: "",
      kindImage: BILL_KIND_IMAGES.contract,
      themePhoto: null,
    });
  });

  it("種別の絵が無い議案（条例など）はテーマの絵", () => {
    expect(
      getBillImage({ ...base, name: "横浜市交通事業条例の一部改正" }, photos)
    ).toEqual({
      src: "/b.webp",
      alt: "",
      kindImage: null,
      themePhoto: photos[1],
    });
  });

  it("種別の絵もテーマの絵も無ければ null", () => {
    expect(
      getBillImage(
        { ...base, name: "横浜市会会議規則の一部改正", tags: [] },
        photos
      )
    ).toBeNull();
  });
});

describe("getBillImageLabel", () => {
  it("種別の絵は種別の名前、テーマの絵は「イメージ」、写真は出さない", () => {
    expect(
      getBillImageLabel({
        src: "",
        alt: "",
        kindImage: BILL_KIND_IMAGES.road,
        themePhoto: null,
      })
    ).toBe("道路の認定");
    expect(
      getBillImageLabel({
        src: "",
        alt: "",
        kindImage: null,
        themePhoto: photos[0],
      })
    ).toBe("イメージ");
    expect(
      getBillImageLabel({
        src: "/x.jpg",
        alt: "x",
        kindImage: null,
        themePhoto: null,
      })
    ).toBeNull();
  });
});
